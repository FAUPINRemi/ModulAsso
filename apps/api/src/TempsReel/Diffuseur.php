<?php

namespace App\TempsReel;

use Psr\Log\LoggerInterface;
use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\HttpKernel\Event\ExceptionEvent;
use Symfony\Component\HttpKernel\Event\TerminateEvent;
use Symfony\Component\HttpKernel\KernelEvents;

/**
 * Événements temps réel (nouveau message, notification) pour le service socket.io (apps/realtime).
 * Ils sont gardés pendant la requête et publiés dans RabbitMQ (exchange "temps_reel") après
 * la validation de la transaction : un navigateur prévenu trouve donc la donnée en base.
 * Une erreur de publication ne casse jamais la requête : le temps réel est un confort.
 */
#[AsEventListener(event: KernelEvents::TERMINATE, method: 'publierEnAttente', priority: -50)]
#[AsEventListener(event: KernelEvents::EXCEPTION, method: 'oublier', priority: -200)]
class Diffuseur
{
    public const EXCHANGE = 'temps_reel';

    /** @var list<array{evenement: string, utilisateurs: list<string>, donnees: array<string, mixed>}> */
    private array $enAttente = [];

    public function __construct(
        private readonly LoggerInterface $logger,
    ) {
    }

    /**
     * @param list<string>         $utilisateurIds destinataires (ids d'utilisateur)
     * @param array<string, mixed> $donnees
     */
    public function diffuser(string $evenement, array $utilisateurIds, array $donnees): void
    {
        $utilisateurIds = array_values(array_unique(array_filter($utilisateurIds, 'is_string')));
        if ($utilisateurIds !== []) {
            $this->enAttente[] = ['evenement' => $evenement, 'utilisateurs' => $utilisateurIds, 'donnees' => $donnees];
        }
    }

    public function oublier(ExceptionEvent $event): void
    {
        $this->enAttente = [];
    }

    public function publierEnAttente(TerminateEvent $event): void
    {
        if ($this->enAttente === []) {
            return;
        }
        $messages = $this->enAttente;
        $this->enAttente = [];

        try {
            $connexion = $this->connecter();
            if ($connexion === null) {
                return;
            }
            $canal = new \AMQPChannel($connexion);
            $exchange = new \AMQPExchange($canal);
            $exchange->setName(self::EXCHANGE);
            $exchange->setType(AMQP_EX_TYPE_FANOUT);
            $exchange->setFlags(AMQP_DURABLE);
            $exchange->declareExchange();
            foreach ($messages as $message) {
                $exchange->publish(
                    json_encode($message, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE),
                    '',
                    AMQP_NOPARAM,
                    ['content_type' => 'application/json', 'delivery_mode' => 1],
                );
            }
            $connexion->disconnect();
        } catch (\Throwable $erreur) {
            $this->logger->warning('Temps réel : publication impossible.', ['erreur' => $erreur->getMessage()]);
        }
    }

    private function connecter(): ?\AMQPConnection
    {
        $hote = getenv('RABBITMQ_HOST') ?: ($_SERVER['RABBITMQ_HOST'] ?? null);
        $fichier = getenv('RABBITMQ_PASSWORD_FILE') ?: ($_SERVER['RABBITMQ_PASSWORD_FILE'] ?? null);
        if (!is_string($hote) || !is_string($fichier) || !is_readable($fichier) || !class_exists(\AMQPConnection::class)) {
            return null;
        }

        $connexion = new \AMQPConnection([
            'host' => $hote,
            'port' => (int) (getenv('RABBITMQ_PORT') ?: 5672),
            'vhost' => getenv('RABBITMQ_VHOST') ?: '/',
            'login' => getenv('RABBITMQ_USER') ?: 'guest',
            'password' => trim((string) file_get_contents($fichier)),
            'connect_timeout' => 2,
            'write_timeout' => 2,
        ]);
        $connexion->connect();

        return $connexion;
    }
}
