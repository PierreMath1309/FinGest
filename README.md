# FinGest

Ton patrimoine, tes dépenses, tes abonnements et des conseils d'investissement, au même endroit.
Une application web installable (PWA) : elle s'ouvre en plein écran depuis l'écran d'accueil de l'iPhone, comme une app normale, et fonctionne hors ligne.

## Mettre FinGest sur ton iPhone (≈ 10 minutes, gratuit)

### 1. Mettre les fichiers sur GitHub
1. Crée un compte sur **github.com** (si ce n'est pas déjà fait).
2. Clique sur **+ → New repository**. Nom : `fingest`. Coche **Public** (obligatoire pour GitHub Pages gratuit). Clique **Create repository**.
3. Sur la page du dépôt, clique **uploading an existing file**.
4. Glisse **tout le contenu** du dossier `fingest` : `index.html`, `app.js`, `sw.js`, `manifest.webmanifest`, `confidentialite.html`, `README.md` et le dossier `icons`. (Le dossier `fingest-sync` ne va **pas** sur GitHub : il va sur Cloudflare.)
5. Clique **Commit changes**.

> Le dépôt est public, mais il ne contient **aucune donnée personnelle** : tes soldes, mouvements et ta clé API restent uniquement sur ton iPhone.

### 2. Activer GitHub Pages
1. Dans le dépôt : **Settings → Pages**.
2. *Source* : **Deploy from a branch**. *Branch* : **main** et **/ (root)**. Clique **Save**.
3. Attends 1 à 2 minutes : ton adresse apparaît en haut, du type `https://ton-pseudo.github.io/fingest/`.

### 3. Installer l'app sur l'iPhone 14
1. Ouvre cette adresse dans **Safari** (pas Chrome).
2. Touche le bouton **Partager** (carré avec une flèche) → **Sur l'écran d'accueil** → **Ajouter**.
3. L'icône FinGest apparaît sur ton écran d'accueil. Ouvre-la depuis là : elle s'affiche en plein écran.

### Mettre à jour l'app plus tard
Remplace les fichiers sur GitHub (**Add file → Upload files**), puis ferme et rouvre FinGest sur ton iPhone : la nouvelle version se charge toute seule. Tes données sont conservées.

## Activer l'IA (FinGest IA)
1. Va sur **console.anthropic.com**, crée un compte, ajoute un peu de crédit et fixe une **limite de dépense mensuelle** (Settings → Limits).
2. **API Keys → Create Key**, copie la clé (`sk-ant-…`).
3. Dans FinGest : menu **⋯ → Réglages** → colle la clé → **Enregistrer**.

La clé reste sur ton téléphone. Quand tu poses une question, FinGest envoie à Claude un résumé de tes comptes, de tes dépenses et de tes abonnements pour te répondre.
L'IA sert aussi à **lire une capture d'écran** (Trade Republic, Revolut, Belfius) pour mettre à jour un solde.

## Passer de la démo à tes vraies données
1. **Réglages → Commencer avec mes vraies données**.
2. **Comptes & connexions** → pour chaque compte, touche **Solde** et indique le montant actuel.
3. **Abonnements & charges → Ajouter** : ton loyer (montant, jour du mois), tes abonnements, ton salaire, tes virements d'épargne. Ils seront ajoutés automatiquement chaque mois.
4. Pour l'historique : **Importer un CSV** depuis Belfius ou Revolut, ou **Capture (IA)** pour Trade Republic.
5. Au quotidien : le bouton **+** pour ajouter une dépense ou une rentrée (ex. *Cadeau de Mamie, 100 €*).

Pense à faire **Réglages → Exporter une sauvegarde** de temps en temps (si tu changes de téléphone ou effaces Safari).

## Nouveautés de la v2
- **Synchronisation bancaire en direct** (Belfius, Revolut) via Enable Banking, un service agréé d'open banking. Elle demande d'installer une fois le petit serveur gratuit du dossier `fingest-sync` : suis son `README.md`.
- **Budget du mois** et carte **« Aujourd'hui »** sur l'accueil : combien tu peux encore dépenser aujourd'hui, ton avance ou ton retard sur le mois, avec des alertes par catégorie.
- **Catégories qui s'apprennent** : corrige un mouvement, et tous ceux du même commerçant suivent.
- **Plus fluide** : calculs mis en cache (chaque écran s'affiche en moins de 50 ms), défilement allégé, et « tirer pour synchroniser » sur l'accueil.

**Trade Republic** n'a pas d'API publique : la capture d'écran lue par l'IA reste la solution la plus pratique. Les versements depuis Belfius vers Trade Republic sont toutefois reconnus automatiquement.

N'oublie pas de mettre aussi `confidentialite.html` sur GitHub : Enable Banking demande cette page.

## Contenu
| Fichier | Rôle |
|---|---|
| `index.html` | Structure et design (couleurs, typographies, animations) |
| `app.js` | Toute la logique : comptes, graphiques, conseils, IA, imports |
| `sw.js` | Mode hors ligne et mises à jour |
| `manifest.webmanifest`, `icons/` | Nom, icône et affichage plein écran sur l'iPhone |

*Les conseils de FinGest sont pédagogiques et ne constituent pas un conseil en investissement réglementé.*
