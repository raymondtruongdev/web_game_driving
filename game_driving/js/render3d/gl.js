import { $ } from "../ui/dom.js";

const glCv = $("gl"), gl = glCv.getContext("webgl", { antialias:true });
const tex = {};

export { glCv, gl, tex };
