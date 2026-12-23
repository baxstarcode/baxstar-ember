/* Loaded by the page after it is usable: <script type="module" src="assets/ember/stage/boot.mjs?v=BUILD">.
   The page itself is one classic script, so this small module is the door into the stage. */
const { mount, supported } = await import(`./engine.mjs${new URL(import.meta.url).search}`);
window.EmberStage = { mount, supported };
window.dispatchEvent(new Event("ember-stage"));
