# Circuit Playground · DEV

A small, independent family electronics lab inspired by snap-together educational kits. Build on a virtual grid, run a simple circuit, follow guided activities, or share a private editing link with another person.

## Run locally
- Node.js 22 or later recommended.
- `npm install`
- `npm test`
- `npm run dev` (Wrangler local Worker and Durable Object).

## Deploy development
Use a separate Cloudflare Worker called **circuit-playground-dev**. Connect this GitHub repository and select **dev** as this Worker's production Git branch (the Worker itself is only the development environment). Build command: `npm test`. Deploy command: `npx wrangler deploy`. Root directory: repository root. Disable non-production branch builds. The configuration declares an SQLite Durable Object migration; no D1, R2 or secrets are required.

Do not connect the release branch to this Worker. Production will receive a separate Worker configuration and namespace after review.

## Controls
Select a part in the palette, choose rotation and layer, and tap a grid point. To stack, choose another layer before tapping a contact on an existing part. Select a placed part to move, rotate, change layer or remove it. Turn a selected S1 on/off with the toolbar. Hold the S2 button to test a momentary switch. Guided activities add one component per step. Local board state is saved in browser storage.

## Shared rooms
Play together creates a random 128-bit room link. Anyone with this link can edit the room, so keep it private. A Durable Object stores one board and synchronizes up to eight connected clients; simultaneous conflicting edits are rejected and the latest board is returned. No accounts, chat, camera, personal information collection or automatic room expiry in v0.1. A disconnected room requires a reload. This development implementation is not intended for public child-facing deployment without a privacy and abuse review.

## Scope / safety
The starting inventory is based on the supplied photograph, not a verified complete kit. The simulator uses an ideal-wire connectivity model and recognizes directly powered loads, polarity and direct shorts. It is not a numerical circuit solver; series loads, mechanical stacking tolerances, voltage drop, current and all physical safety conditions are not fully modeled. The component footprints and lesson layouts need physical verification. Switch off real power during assembly and have an adult check before energizing. Do not use this software as a guarantee of electrical safety.

Part images are cropped from the supplied family kit photograph and normalized to terminal spacing. WebP files are stored in public/parts; the original full photograph is not published. Transparent plastic may retain traces of the background, and moving-state highlights are illustrative. No manufacturer's catalog photographs are copied. Independent educational project; not affiliated with Elenco.

## Branches
- dev: development and review
- main: reserved for production releases
