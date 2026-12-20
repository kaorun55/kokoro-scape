import { renderer, drawFrame } from "./world.js";

renderer.setAnimationLoop((ms) => drawFrame(ms));
