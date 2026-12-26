import * as T from './vendor/three.module.min.js'

// All paint is applied in the casting's local coordinates. Reflections move with
// the viewer while the brush marks and the mortar remain fixed to the piece.
export const porcelain = new T.MeshPhongMaterial({
  vertexColors: true,
  specular: 0xb6a597,
  shininess: 84,
})
porcelain.onBeforeCompile = (shader) => {
  shader.vertexShader =
    'attribute float surfaceKind; varying float vKind; varying vec3 clay;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n clay=position; vKind=surfaceKind;',
    )
  shader.fragmentShader =
    'varying vec3 clay; varying float vKind;\n' +
    shader.fragmentShader
      .replace(
        '#include <color_fragment>',
        `
    #include <color_fragment>
    float u=clay.x+clay.z;
    float v=clay.y;
    float wobble=sin(u*15.+sin(v*16.))*0.0025+sin(u*6.1+v*.3)*.005;
    float wash=sin(u*5.6+v*3.1)*sin(v*9.+u*2.);
    float strokes=sin((v+wobble)*102.+sin(u*3.2))*sin(u*5.3);
    diffuseColor.rgb*=1.+.064*wash+.026*strokes;
    if(vKind>.5){
      // Slightly uneven stretcher bond under a translucent colour wash.
      vec2 courses=vec2(u+.005*sin(v*22.),v+wobble)*vec2(3.45,7.5);
      courses.x+=.5*mod(floor(courses.y),2.);
      vec2 seam=abs(fract(courses)-.5);
      float mortar=smoothstep(.41,.496,max(seam.x,seam.y));
      float tint=fract(sin(dot(floor(courses),vec2(23.19,7.1)))*541.81);
      float lod=1.-smoothstep(.36,.96,length(fwidth(courses)));
      diffuseColor.rgb *= 1.+lod*((tint-.5)*.27-mortar*.27);
      diffuseColor.rgb += vec3(.042,.03,.019)*mortar*lod;
    }
    `,
      )
      .replace(
        '#include <opaque_fragment>',
        `
    // The glaze catches broad reflections and sharper highlights on mouldings.
    vec3 n=normalize(normal+vec3(.016*sin(u*7.+v*1.8),.013*sin(v*6.+u*3.),.0));
    vec3 eye=isOrthographic?vec3(0.,0.,1.):normalize(vViewPosition);
    vec3 r=reflect(-eye,n);
    float edge=pow(1.-clamp(dot(n,eye),0.,1.),4.);
    float streak=pow(max(0.,dot(r,normalize(vec3(-.7,.4,.55)))),31.);
    float skylight=pow(max(0.,dot(r,normalize(vec3(.6,.58,-.57)))),14.);
    float strip=exp(-110.*pow(abs(r.x+.32+.17*r.y),2.))*smoothstep(-.2,.36,r.y);
    outgoingLight += vec3(1.,.92,.77)*(.66*streak+.27*strip)
                  + vec3(.72,.86,1.)*(.42*skylight+.22*edge+.023*max(r.y,0.));
    #include <opaque_fragment>
    `,
      )
}
// Amber glass around the edges, near-white candlelight through the centre.
export const glass = new T.MeshBasicMaterial({ vertexColors: true })
const edge = new T.Color(1, .22, .025), center = new T.Color(1, .89, .36)
export function windowLight(glow) {
  if (glow) {
    edge.set(glow).multiplyScalar(.89)
    center.set(glow).lerp(new T.Color(0xfff9e7), .72)
  } else {
    edge.setRGB(1, .22, .025)
    center.setRGB(1, .89, .36)
  }
}
glass.onBeforeCompile = (shader) => {
  shader.uniforms.paneEdge = { value: edge }
  shader.uniforms.paneCenter = { value: center }
  shader.vertexShader =
    'varying vec2 pane;\n' +
    shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n pane=uv;')
  shader.fragmentShader =
    'uniform vec3 paneEdge, paneCenter; varying vec2 pane;\n' +
    shader.fragmentShader.replace(
      '#include <color_fragment>',
      `
    #include <color_fragment>
    float heat=1.-smoothstep(.07,.72,length((pane-vec2(.49,.41))*vec2(.94,1.05)));
    diffuseColor.rgb=diffuse * mix(paneEdge,paneCenter,heat);
    `,
    )
}
