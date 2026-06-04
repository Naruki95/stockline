# 📦 StockLine - Application de Gestion de Stock

Ce projet est une application complète de gestion de stock développée avec une architecture robuste, moderne et conteneurisée. Elle permet de suivre un catalogue de produits alimentaires et non-alimentaires ainsi que leurs mouvements de stock.

---

## 🚀 Option 1 : Démarrage avec Docker (Recommandé)

Le projet est entièrement conteneurisé avec **Docker** et s'appuie sur **Azure SQL Edge** (une version légère de SQL Server optimisée pour les architectures Intel et ARM/Apple Silicon M1/M2/M3/M4).

### 🛠️ Prérequis
* Docker Desktop installé et démarré.

### ⚡ Lancement de l'application
À la racine globale du projet (là où se trouve ce fichier docker-compose.yml), exécutez la commande suivante pour compiler et lancer l'ensemble des conteneurs :
```bash
docker-compose up --build
```
Une fois le processus terminé, ouvrez votre navigateur :

  Application Web (Front-end) : http://localhost:3000
  API REST (Back-end) : http://localhost:5001

Note : Au tout premier démarrage, si la base de données Azure SQL est vide, un jeu de données de test complet (10 produits riches et leurs historiques de mouvements) est automatiquement injecté par notre script d'initialisation (DbInitializer).

## 💻 Option 2 : Démarrage en Développement Local (Sans Docker)

Si vous préférez lancer les applications de manière indépendante directement sur votre machine hôte :

# 1. Back-end (.NET 10)
Allez dans le dossier du serveur, restaurez les packages NuGet et lancez l'application :

```Bash
cd backend/src/StockLine.Api/
dotnet restore
dotnet run
```

Comportement : L'API détecte l'absence de l'environnement Docker et bascule automatiquement sur une base locale SQLite autonome (stockline.db). Si celle-ci n'existe pas, elle est créée et alimentée à la volée.
Adresse par défaut : http://localhost:5196

# 2. Front-end (React / Vite)

Ouvrez un nouveau terminal, allez dans le dossier du Front-end, installez les packages Node.js et lancez le serveur de développement :

```Bash
cd frontend/stockline-web/
npm install
npm run dev
```

Adresse par défaut : http://localhost:5173

---

## 🛑 Gestion des conflits de Ports & Diagnostics

L'application Docker utilise par défaut le port 3000 (Front) et le port 5001 (Back). Si l'application refuse de démarrer car un port est déjà utilisé, voici comment procéder.

# 🔍 1. Diagnostiquer : Quel processus utilise mes ports ?
Pour identifier le logiciel qui bloque un port (3000 ou 5001), exécutez l'une de ces commandes dans votre terminal :

  Sur macOS :

```Bash
sudo lsof -i tcp:5001
```

(Note sur Mac : Le port 5000/5001 est souvent squatté par le récepteur AirPlay natif dans Réglages Système > Général > AirPlay et HandOff).

  Sur Linux :
```Bash
sudo ss -lptn 'sport = :5001'
```

# ou

```Bash
sudo netstat -tulpn | grep 5001
```

## 🛠️ 2. Résoudre : Comment changer les ports de l'environnement Docker ?
Si vous ne pouvez pas libérer les ports de votre machine, vous pouvez modifier les ports externes de Docker sans toucher au code source. Ouvrez le fichier docker-compose.yml et modifiez la partie gauche de la configuration des ports ("PORT_PC:PORT_CONTENEUR") :
YAML
# Dans docker-compose.yml :
services:
  stockline-frontend:
    # ...
    ports:
      - "3050:80" # <-- Exemple : Le Front passe sur http://localhost:3050

  stockline-api:
    # ...
    ports:
      - "5002:8080" # <-- Exemple : Le Back passe sur http://localhost:5002

⚠️ Attention : Si vous modifiez le port externe du Back dans Docker (ex: 5002), vous devez impérativement mettre à jour l'URL cible appelée par le Front dans le fichier de configuration de production frontend/.env.production :
Plaintext

  VITE_API_URL=http://localhost:5002/api

Puis, reconstruisez le projet avec : docker-compose up --build.

## 🛠️ 3. Résoudre : Comment changer les ports en Local (Hors Docker) ?
Si vous changez les ports par défaut en local (5196 pour .NET ou 5173 pour Vite) et que le Front n'arrive plus à joindre l'API, il vous suffit de synchroniser l'URL dans le fichier de configuration locale frontend/.env :

Plaintext

  VITE_API_URL=http://localhost:[VOTRE_NOUVEAU_PORT_BACK]/api

---

## 🧠 Choix techniques et Hypothèses
Architecture DDD (Domain-Driven Design) : Le Back-end isole rigoureusement la logique métier (Domain), des détails techniques de stockage (Infrastructure, Persistence) et de l'exposition applicative (Api).

Polymorphisme et Encapsulation : La classe Product est abstraite. Elle isole les règles spécifiques aux produits alimentaires (FoodProduct avec gestion de péremption) et non-alimentaires (NonFoodProduct avec états d'emballage). Les modifications de collections (mouvements) passent uniquement par les invariants métiers de l'agrégat (RecordSupply, RecordSale).

Value Objects : La référence produit utilise un type personnalisé encapsulé Ean13 au lieu d'une simple chaîne, garantissant la validité structurelle des codes-barres dès l'instanciation.

Persistance Hybride : L'application commute dynamiquement son DbContext sur Azure SQL Edge en mode Dockerisé, et sur SQLite (stockline.db) en développement local classique.

Sécurité CORS Dynamique : Remplacement de la politique globale permissive (AllowAnyOrigin) par une politique stricte filtrée par variable d'environnement (AllowedOrigins), s'adaptant selon que l'application tourne sur le port 5173 (local) ou 3000 (Docker).

---

## 🤖 Utilisation de l'Intelligence Artificielle
L'IA Gemini a été utilisée comme copilote technique tout au long du projet :
Résolution système : Identification du conflit du port 5000 lié à AirPlay sur macOS.

Docker Apple Silicon : Remplacement de l'image classique MSSQL par l'image ARM azure-sql-edge pour contourner les plantages d'émulation QEMU.

Peuplement DDD (Seeding) : Écriture d'un DbInitializer respectant l'encapsulation DDD (utilisation des constructeurs typés avec Ean13 et des méthodes métiers de l'agrégat plutôt qu'une insertion brute en base).

## ⏱️ Temps de réalisation

* **Temps total :** ~10 heures
  * **Architecture & Métier Back-end (DDD) :** 2h00 (Conception des entités, Value Objects, règles métiers)
  * **Infrastructure & Persistance :** 2h30 (Configuration EF Core, DbContext, Répertoires, Script de Seeding automatique)
  * **Développement du Front-end (React) :** 3h30 (Composants graphiques, intégration Axios, gestion du cycle de vie et affichage du catalogue)
  * **Conteneurisation (Docker-Compose) :** 1h00 (Création des Dockerfiles, orchestration et résolution des conflits système de ports)
  * **Recette finale & Documentation :** 1h00 (Tests croisés local/Docker, rédaction du présent README)
