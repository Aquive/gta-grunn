// Toetsen en overlays per frame (stap 6b 'main.js opknippen'): changelog/help/Esc/kaart/foto/highscores/video/
// ansichtkaart/verken, respawn (R), vastzitten (U), E/F, vervoer (1–4/Tab), mute/bel/fietsblik.
// `input` (src/input.js) heeft randjes die bij consume* gewist worden: de volgorde van de consume-aanroepen en van
// de neveneffecten (menu.toggle zet game.paused, dat de latere toetsen weer lezen) is precies die van de oude
// framelus in main.js. Niet herordenen.
import { loadHighscores } from './score.js';

/**
 * Aanmaken waar main.js vroeger zijn Esc-luisteraar zette: vóór createChangelog, want die zet zijn eigen Esc-handler en
 * wij moeten eerder zien of de changelog open stond (Esc sluit alleen het bovenste overlay).
 */
export function createGameKeys() {
  const clOpen = () => document.getElementById('changelog')?.hidden === false;
  let escHadChangelog = false;
  addEventListener('keydown', (e) => { if (e.code === 'Escape') escHadChangelog = clOpen(); }); // vóór changelog's eigen Esc-handler
  let d = null; // deps uit attachFrame
  let vervoerStart = null;

  return {
    /** Changelog open (blokkeert kaart/foto/E/… en de interactie-update). */
    clOpen,

    /** Vlak vóór de framelus: alles wat de toetsen per frame raken. `vervoerStart` = parseVervoer(?vervoer=). */
    attachFrame(deps) { d = deps; vervoerStart = deps.vervoerStart ?? null; },

    /** Begin van de frame: T/J (omgeving), overlays (changelog, help, Esc, kaart, foto, highscores, video, ansicht, verken). */
    overlays() {
      const { input, env, ui, changelog, helpOverlay, interact, bigmap, freecam, menu, videoRec, ansicht, verken, inspect, game, ps } = d;
      env.handleInput(input, (m, ms) => ui.flash(m, ms)); // T dagcyclus, J weer
      if (input.consumeChangelog() && !bigmap.isOpen && !menu.isOpen && !freecam.active) changelog.toggle();
      // Esc sluit alleen het bovenste overlay (changelog sluit zichzelf in changelog.js)
      if (input.consumeHelp() && !clOpen()) helpOverlay.toggle();
      const esc = input.consumeMenu();
      if (esc && helpOverlay.isOpen) helpOverlay.close();
      else if (esc && !escHadChangelog) { if (interact.escape()) { /* bekijkmodus verlaten, geen menu */ } else if (bigmap.isOpen) bigmap.close(); else if (freecam.active) freecam.stop(); else menu.toggle(); }
      if (input.consumeMap() && !menu.isOpen && !freecam.active && !clOpen()) bigmap.toggle();
      if (input.consumePhoto() && !menu.isOpen && !bigmap.isOpen && !clOpen() && !inspect) freecam.toggle();
      if (input.consumeHighscores()) ui.toggleHighscores(loadHighscores(localStorage));
      if (input.consumeVideo()) videoRec.toggle();
      if (input.consumeAnsicht() && !menu.isOpen && !bigmap.isOpen && !clOpen() && !helpOverlay.isOpen && !verken.isOpen && !inspect) ansicht.toggle();
      if (input.consumeVerken() && !menu.isOpen && !bigmap.isOpen && !clOpen() && !helpOverlay.isOpen && !inspect) verken.toggle();
      if (game.paused) ps.acc = 0;
    },

    /**
     * Speleracties: R respawn, U vastzitten, Forum-spawn, invoer lezen, E, F (longboard), ?vervoer=, vervoer 1–4.
     * Geeft `{ inp0, inp }`: ruwe invoer en de invoer voor de speler (stil tijdens bekijken/toren/bus).
     */
    actions(dt) {
      const { input, game, inspect, carFront, freecam, bigmap, menu, interact, unstuck, onFoot, car, ps, player, ui, torenFx, ov, eActions, glijden, bewegen, vervoer, verken, safe, respawn } = d;
      if (input.consumeRespawn() && !game.paused) respawn();
      if (input.consumeUnstuck() && !game.paused && !inspect && !freecam.active && !bigmap.isOpen && !menu.isOpen && !clOpen()) {
        if (unstuck.activate(onFoot.active ? onFoot.actor : car, onFoot.active)) {
          const a = onFoot.active ? onFoot.actor : car;
          ps.resync(a, { clearFoot: true });
        } else ui.flash('Geen vrije plek in de buurt', 1500);
      }
      player.applyForumSpawn(); // Forum/toren: te voet op de plek zodra de figuur vrij staat
      const inp0 = input.read(), inp = interact.viewing || torenFx?.busy || ov.riding ? { throttle: 0, steer: 0, handbrake: false, run: false } : inp0; // bekijken: speler staat stil
      if (input.consumeInteract() && !game.paused && !inspect && !carFront && !freecam.active && !bigmap.isOpen && !clOpen()) {
        eActions.press(); // src/interactionSystem.js
      }
      if (input.consumeBoard() && !game.paused && !inspect && !freecam.active && !bigmap.isOpen && !clOpen() && onFoot.active && !onFoot.busy) {
        const msg = glijden.pressBoard(onFoot.actor, ps.footY); // F: longboard (op het Forumdak: ringenparcours)
        if (msg) { ui.flash(msg, 2200); ps.resync(onFoot.actor, { snap: 'none' }); }
      }
      if (vervoerStart && !player.forumSpawn && !onFoot.busy && !game.paused) { vervoer.go(vervoerStart, { quiet: true }); vervoerStart = null; } // ?vervoer=
      safe('vervoer', () => vervoer.update(dt, input, { blocked: game.paused || !!inspect || freecam.active || bigmap.isOpen || menu.isOpen || clOpen() || verken.isOpen || interact.viewing }));
      if (!onFoot.active && (glijden.active || bewegen.zipping)) { glijden.reset(); bewegen.reset(); } // ingestapt
      return { inp0, inp };
    },

    /** Na de wereld-stappen vóór de vaste stap: M mute, bel, Q fietsblik, rechterstick rondkijken. */
    late(now, inp0) {
      const { input, game, menu, audio, ride, freecam, ui } = d;
      if (input.consumeMute()) menu.setMuted(audio.toggleMute());
      if (input.consumeBell() && ride?.riding && !game.paused) ride.bell(now / 1000);
      if (input.consumeBikeView() && ride?.active && !game.paused && !freecam.active) ui.flash(ride.toggleView(), 1600); // fiets: Q = first person (src/rideBike.js, lib/fietsCam.js)
      ride?.setLook(inp0.look?.[0] ?? 0, inp0.look?.[1] ?? 0); // rechterstick: rondkijken in FP
    },
  };
}
