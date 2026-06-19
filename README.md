# Monopoly Secret Bank

A mobile-friendly Monopoly money tracker with:
- Banker-only transaction screen
- Private player balance screens
- Player PINs
- Transaction history
- Reset game button
- Monopoly-inspired colors

## Important security note
This is made for family/friends game night. It stops normal in-game cheating through the UI by using PINs and a transaction log. It is not a bank-grade security system.

## Setup overview
You will use:
1. Supabase = free database where game balances are saved
2. Vercel = free website hosting

## Step 1: Create Supabase database
1. Go to supabase.com and create a free account.
2. Create a new project.
3. Open SQL Editor.
4. Copy everything from `supabase_schema.sql`.
5. Paste it into SQL Editor and click Run.
6. Go to Project Settings > API.
7. Copy:
   - Project URL
   - anon public key

## Step 2: Put this app on GitHub
1. Go to github.com and create a free account if needed.
2. Create a new repository named `monopoly-secret-bank`.
3. Upload these files:
   - index.html
   - styles.css
   - app.js
   - package.json
   - supabase_schema.sql
   - README.md

## Step 3: Host on Vercel
1. Go to vercel.com.
2. Sign in with GitHub.
3. Click Add New Project.
4. Select `monopoly-secret-bank`.
5. Click Deploy.
6. Open your new website link.

## Step 4: First app setup
1. Open your Vercel website.
2. Paste Supabase Project URL.
3. Paste Supabase anon public key.
4. Click Save setup.

Each phone needs to do Step 4 once.

## Step 5: Create a game
1. Banker opens the website.
2. Enter new game code, like `FAMILY1`.
3. Create a banker PIN.
4. Add player names and PINs, one per line:

Manjot,1111
Player 2,2222
Player 3,3333
Player 4,4444

5. Click Create game.
6. Share the game code with players.
7. Share each player's PIN privately.

## How to use
- Banker logs in with game code + banker PIN.
- Players log in with game code + their own PIN.
- Banker records all payments.
- Players can only see their own balance and their own transactions.

