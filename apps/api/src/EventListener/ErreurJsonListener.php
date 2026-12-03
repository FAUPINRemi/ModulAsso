<?php

namespace App\EventListener;

use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpKernel\Event\ExceptionEvent;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\HttpKernel\KernelEvents;

/**
 * Transforme toute exception en JSON {code, message} uniforme.
 * Jamais de trace ni de message interne exposé hors dev (APP_DEBUG=0 en prod).
 */
#[AsEventListener(event: KernelEvents::EXCEPTION, method: 'surException', priority: 0)]
class ErreurJsonListener
{
    public function __construct(
        private readonly bool $debug,
    ) {
    }

    public function surException(ExceptionEvent $event): void
    {
        $exception = $event->getThrowable();
        $statut = $exception instanceof HttpExceptionInterface ? $exception->getStatusCode() : 500;
        $message = $exception instanceof HttpExceptionInterface || $this->debug
            ? $exception->getMessage()
            : 'Erreur interne.';

        $event->setResponse(new JsonResponse(['code' => $statut, 'message' => $message], $statut));
    }
}
