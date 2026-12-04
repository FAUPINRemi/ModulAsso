// Service temps réel d'Alvéo : relaie aux navigateurs (socket.io) les événements que l'API
// publie dans RabbitMQ (exchange "temps_reel", voir App\TempsReel\Diffuseur).
// Il ne lit pas la base : l'API choisit déjà les destinataires (ids d'utilisateur).
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import amqp from "amqplib";
import { Server } from "socket.io";
import { lireCookie, origineAcceptee, utilisateurDuJeton } from "./jeton.js";

const PORT = Number(process.env.PORT ?? 3001);
const SECRET = readFileSync(process.env.APP_SECRET_FILE ?? "/run/secrets/app_secret", "utf8");
const ORIGINE = (process.env.PUBLIC_URL ?? "").replace(/\/$/, "");
const COOKIE_SESSION = "alveo_session";
const EXCHANGE = "temps_reel";
// maj : une donnée de la structure a changé (événement, dispo, tâche, stock...), l'écran se rafraîchit.
const EVENEMENTS = new Set(["message", "notification", "conversation", "maj"]);

const http = createServer((requete, reponse) => {
  if (requete.url === "/sante") {
    reponse.writeHead(200, { "Content-Type": "application/json" }).end('{"statut":"ok"}');
    return;
  }
  reponse.writeHead(404).end();
});

const io = new Server(http, {
  path: "/socket.io",
  serveClient: false,
  allowRequest: (requete, rappel) => rappel(null, origineAcceptee(requete.headers, ORIGINE)),
});

io.use((socket, suite) => {
  const utilisateur = utilisateurDuJeton(lireCookie(socket.handshake.headers.cookie, COOKIE_SESSION), SECRET);
  if (!utilisateur) return suite(new Error("non_autorise"));
  socket.data.utilisateur = utilisateur;
  suite();
});

io.on("connection", (socket) => {
  socket.join(`u:${socket.data.utilisateur}`);
});

async function ecouterRabbitMQ() {
  try {
    const connexion = await amqp.connect({
      hostname: process.env.RABBITMQ_HOST ?? "rabbitmq",
      port: Number(process.env.RABBITMQ_PORT ?? 5672),
      vhost: process.env.RABBITMQ_VHOST ?? "/",
      username: process.env.RABBITMQ_USER ?? "guest",
      password: readFileSync(process.env.RABBITMQ_PASSWORD_FILE ?? "/run/secrets/rabbitmq_password", "utf8").trim(),
    });
    connexion.on("error", () => {});
    connexion.on("close", () => setTimeout(ecouterRabbitMQ, 3000));

    const canal = await connexion.createChannel();
    await canal.assertExchange(EXCHANGE, "fanout", { durable: true });
    // File propre à cette instance, détruite à l'arrêt : les événements temps réel ne se rejouent pas.
    const { queue } = await canal.assertQueue("", { exclusive: true, autoDelete: true });
    await canal.bindQueue(queue, EXCHANGE, "");
    await canal.consume(
      queue,
      (message) => {
        if (!message) return;
        try {
          const { evenement, utilisateurs, donnees } = JSON.parse(message.content.toString());
          if (!EVENEMENTS.has(evenement) || !Array.isArray(utilisateurs)) return;
          for (const id of utilisateurs) io.to(`u:${id}`).emit(evenement, donnees);
          // Trace sans donnée personnelle : utile pour voir que la chaîne API, RabbitMQ, navigateur fonctionne.
          console.log(`${evenement} : ${utilisateurs.length} destinataire(s), ${io.engine.clientsCount} connexion(s) ouverte(s)`);
        } catch {
          // Message illisible : ignoré.
        }
      },
      { noAck: true },
    );
    console.log("RabbitMQ : écoute de l'exchange", EXCHANGE);
  } catch (erreur) {
    console.warn("RabbitMQ indisponible, nouvel essai dans 3 s :", erreur.message);
    setTimeout(ecouterRabbitMQ, 3000);
  }
}

http.listen(PORT, () => console.log(`Temps réel prêt sur le port ${PORT}`));
ecouterRabbitMQ();
