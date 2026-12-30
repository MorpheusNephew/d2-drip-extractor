import { relaxArms } from "./pose";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { armor, shader } from "./assets";
import type { Dye } from "./assets";
import { resolveDetail, usesThinFilm } from "./dye";
import { readModel } from "./tgx";

export interface Piece {
  base: number;
  ornament: number;
  shader: number;
}
export interface SceneOptions {
  guardian: number;
  pieces: Piece[];
  female: boolean;
  focus: number;
  light: number;
  version: string;
}
function material(
  maps: T.Texture[],
  dyes: Dye[],
  index: number,
  time: T.Uniform<number>,
  resources: (T.Material | T.Texture | T.BufferGeometry)[],
) {
  function repeat(canvas?: HTMLCanvasElement) {
    if (!canvas) {
      return null;
    }
    const detail = new T.CanvasTexture(canvas);
    detail.wrapS = detail.wrapT = T.RepeatWrapping;
    detail.flipY = false;
    resources.push(detail);
    return detail;
  }
  // Both shades of a dye share detail images. Keep material parameters
  // separate so one mesh can contain all six armor finishes.
  const layers = Array.from({ length: 3 }, (_, slot) => {
    const dye = dyes.find((d) => d.slot_type_index === slot) ?? dyes[0];
    return {
      dye,
      pattern: repeat(dye?.detail),
      normal: repeat(dye?.detailNormal),
    };
  });
  const palette = layers.flatMap(({ dye, pattern, normal }) =>
    (["primary", "secondary"] as const).map((prefix) => {
      const props = dye?.material_properties;
      const mapping = resolveDetail(props, prefix);
      const tint = props?.[prefix + "_albedo_tint"] ?? [1, 1, 1];
      const params = props?.[prefix + "_material_params"] ?? [0, 0, 0, 0];
      return {
        original: dye && !dye.shaderId ? 1 : 0,
        film: usesThinFilm(dye?.shaderId, mapping.projected, Boolean(pattern))
          ? 1
          : 0,
        tint: new T.Color().fromArray(tint),
        glow: new T.Color().fromArray(
          props?.[prefix + "_emissive_tint_color"] ?? tint,
        ),
        worn: new T.Color().fromArray(mapping.worn ?? tint),
        wear: new T.Vector4().fromArray(mapping.remap ?? [1, 0, 0, 1]),
        diffuseUV: new T.Vector4().fromArray(mapping.diffuse),
        normalUV: new T.Vector4().fromArray(mapping.normal),
        weights: new T.Vector4(
          pattern ? 0.8 : 0,
          normal ? 0.85 : 0,
          params[3],
          mapping.projected ? 1 : 0,
        ),
      };
    }),
  );
  const options = {
    map: maps[0],
    normalMap: maps[1],
    side: T.DoubleSide,
  } as const;
  const mat = palette.some((paint) => paint.film)
    ? new T.MeshPhysicalMaterial({
        ...options,
        iridescence: 0.68,
        iridescenceIOR: 1.4,
        sheen: 1,
      })
    : new T.MeshStandardMaterial(options);
  mat.onBeforeCompile = (program) => {
    Object.assign(program.uniforms, {
      effectTime: time,
      finishes: { value: palette },
      fallbackDye: { value: index >= 0 && index < 6 ? index : 0 },
      hasSlots: { value: Boolean(maps[3]) },
      slotMap: { value: maps[3] ?? maps[0] },
      gearMask: { value: maps[2] },
      patterns: { value: layers.map((layer) => layer.pattern ?? maps[0]) },
      bumps: { value: layers.map((layer) => layer.normal ?? maps[1]) },
    });
    program.fragmentShader =
      `
      struct Finish {
        float original; float film; vec3 tint; vec3 glow; vec3 worn; vec4 wear;
        vec4 diffuseUV; vec4 normalUV; vec4 weights;
      };
      uniform Finish finishes[6];
      uniform float effectTime;
      uniform int fallbackDye;
      uniform bool hasSlots;
      uniform sampler2D slotMap, gearMask, patterns[3], bumps[3];

      int panel(vec2 uv) {
        if (!hasSlots) return fallbackDye;
        vec4 tag=texture2D(slotMap,uv);
        if (tag.a<=0.5) return fallbackDye;
        // Packed RGB codes, with black reserved for the part fallback.
        int code=int(dot(step(vec3(0.5),tag.rgb),vec3(1.,2.,4.)));
        const int channel[8]=int[8](-1,1,2,3,4,1,4,5);
        return code==0 ? fallbackDye : channel[code];
      }
    ` +
      program.fragmentShader
        .replace(
          "#include <map_fragment>",
          `
      int layer=panel(vMapUv);
      Finish paint=finishes[layer];
      float repeatScale=mix(mix(3.,8.,paint.weights.w),2.,paint.film);
      vec2 patternUV=vMapUv*repeatScale*paint.diffuseUV.xy+paint.diffuseUV.zw;
      vec2 bumpUV=vMapUv*repeatScale*paint.normalUV.xy+paint.normalUV.zw;
      patternUV+=paint.film*effectTime*vec2(.012,-.026);
      bumpUV+=paint.film*effectTime*vec2(-.016,.009);
      // WebGL requires constant sampler indices. Compute gradients before
      // branching to avoid seams where neighboring pixels select other dyes.
      vec2 dx=dFdx(patternUV),dy=dFdy(patternUV);
      vec2 nx=dFdx(bumpUV),ny=dFdy(bumpUV);
      vec4 patternSample;
      vec2 detailNormalXY;
      if(layer<2){
        patternSample=textureGrad(patterns[0],patternUV,dx,dy);
        detailNormalXY=textureGrad(bumps[0],bumpUV,nx,ny).xy;
      }else if(layer<4){
        patternSample=textureGrad(patterns[1],patternUV,dx,dy);
        detailNormalXY=textureGrad(bumps[1],bumpUV,nx,ny).xy;
      }else{
        patternSample=textureGrad(patterns[2],patternUV,dx,dy);
        detailNormalXY=textureGrad(bumps[2],bumpUV,nx,ny).xy;
      }
      vec4 mask=texture2D(gearMask,vMapUv);
      vec3 raw=texture2D(map,vMapUv).rgb;
      float painted=step(40./255.,mask.a);
      float intact=clamp((mask.a*255.-48.)/207.,0.,1.);
      vec3 grain=mix(vec3(1.),2.*patternSample.rgb,paint.weights.x);
      vec3 base=pow(raw,vec3(2.2));
      float coverage=clamp(paint.wear.x+paint.wear.y*intact,paint.wear.z,paint.wear.z+paint.wear.w);
      float wornWeight=(hasSlots||paint.weights.w>0.) ? 1.-clamp(coverage,0.,1.) : 0.;
      vec3 tint=mix(paint.tint,paint.worn,wornWeight);
      // Preserve the base plate and moderate contrast on projected fabrics.
      grain=mix(grain,mix(vec3(1.),grain,.38),paint.weights.w);
      vec3 finish=tint*sqrt(max(tint,vec3(0.)))*1.8*pow(max(raw,vec3(.001))*1.7,vec3(1.6))*grain;
      if(!hasSlots && paint.weights.w==0.) finish=mix(finish,base,intact*intact*.12);
      if(paint.weights.w>0.){
        finish+=tint*base*.5;
        totalEmissiveRadiance+=painted*mask.r*grain*min(tint,vec3(1.))*vec3(.14,.18,.23);
      }
      #ifdef USE_IRIDESCENCE
        // Approximate the optical thickness from the two independent
        // intensity channels in the mobile cloud and star detail plates.
        float filmMask=painted*paint.film;
        float cloud=smoothstep(.1,.75,mix(patternSample.r,patternSample.a,.45));
        if(filmMask>0.){
          // Retain light woven markings on very dark dyes. Multiplying
          // the plate by near-black tints alone loses the weave.
          float dark=1.-smoothstep(.04,.35,tint.g);
          vec3 weave=max(raw-.45,vec3(0.));
          finish*=vec3(.86,.83,1.)*(.62+cloud);
          finish+=dark*weave*weave*vec3(8.,9.,10.)*(.65+cloud);
          totalEmissiveRadiance*=vec3(.84,.8,1.);
        }
      #endif
      // Default dyed leather uses linear albedo. Preserve its midtones
      // instead of applying the contrast curve used for shader overrides.
      if(hasSlots && layer>=4 && paint.original>0.){
        finish=mix(finish,tint*pow(raw*1.7,vec3(1.6))*grain,.8);
      }
      float metalPanel=hasSlots ? painted*smoothstep(.65,.95,paint.weights.z) : 0.;
      finish*=mix(1.,.35,metalPanel);
      diffuseColor.rgb=mix(base,finish,painted)*mask.r;
      totalEmissiveRadiance+=paint.glow*max(0.,(mask.b*255.-40.)/215.);
    `,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
      normal=normalize(normal+tbn*vec3((detailNormalXY*2.-1.)*painted*paint.weights.y*mix(1.,.2,paint.weights.w),0.));`,
        )
        .replace(
          "#include <lights_physical_fragment>",
          `#include <lights_physical_fragment>
      #ifdef USE_IRIDESCENCE
        material.iridescence*=filmMask;
        material.iridescenceThickness=mix(290.,420.,cloud);
        material.roughness=mix(material.roughness,.32+.2*cloud,filmMask*.65);
        material.sheenColor=vec3(.12,.23,.38)*filmMask*(.4+cloud);
        material.sheenRoughness=.5;
      #endif`,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          "float roughnessFactor=clamp(1.0-mask.g+.14*paint.weights.w-.14*metalPanel,.24-.04*metalPanel,.94);",
        )
        .replace(
          "#include <metalnessmap_fragment>",
          "float metalnessFactor=mix(min(1.0,mask.a*255.0/27.0),paint.weights.z,painted);",
        );
  };
  return mat;
}
async function piece(
  item: Piece,
  female: boolean,
  v: string,
  relaxed: boolean,
  warlock: boolean,
  time: T.Uniform<number>,
) {
  const [model, colors] = await Promise.all([
    armor(item.ornament || item.base, female, v),
    shader(item.shader, v),
  ]);
  const { gear } = model;
  const dyes = [
    ...(gear.locked_dyes ?? []),
    ...colors,
    ...(gear.custom_dyes ?? []),
    ...(gear.default_dyes ?? []),
  ];
  const group = new T.Group();
  const resources: (T.Material | T.Texture | T.BufferGeometry)[] = [];
  const dispose = () => resources.forEach((resource) => resource.dispose());
  try {
    for (const mesh of model.meshes) {
      if (!relaxed && mesh.collar) {
        continue;
      }
      const maps = mesh.textures.map((canvas, mapIndex) => {
        const texture =
          canvas instanceof HTMLCanvasElement
            ? new T.CanvasTexture(canvas)
            : new T.DataTexture(canvas.data, canvas.width, canvas.height);
        if (mesh.direct && mapIndex === 0) {
          texture.colorSpace = T.SRGBColorSpace;
        }
        texture.magFilter = T.LinearFilter;
        texture.minFilter = T.LinearMipmapLinearFilter;
        texture.generateMipmaps = true;
        if (mapIndex === 3) {
          texture.generateMipmaps = false;
          texture.minFilter = texture.magFilter = T.NearestFilter;
        }
        texture.needsUpdate = true;
        texture.flipY = false;
        resources.push(texture);
        return texture;
      });
      for (const m of mesh.models) {
        const { attrs, parts } = readModel(m, mesh.data);
        if (relaxed) {
          relaxArms(m, mesh.data, attrs, female, warlock);
        }
        const geometry = new T.BufferGeometry();
        resources.push(geometry);
        geometry.setAttribute(
          "position",
          new T.Float32BufferAttribute(attrs.position, 3),
        );
        geometry.setAttribute(
          "normal",
          new T.Float32BufferAttribute(attrs.normal, 3),
        );
        geometry.setAttribute(
          "uv",
          new T.Float32BufferAttribute(attrs.texcoord, 2),
        );
        const indices: number[] = [],
          materials: T.Material[] = [];
        for (const p of parts) {
          geometry.addGroup(indices.length, p.indices.length, materials.length);
          const mat = mesh.direct
            ? new T.MeshStandardMaterial({
                map: maps[0],
                normalMap: maps[1],
                roughnessMap: maps[2],
                side: T.DoubleSide,
              })
            : material(maps, dyes, p.dye, time, resources);
          materials.push(mat);
          resources.push(mat);
          for (const i of p.indices) {
            indices.push(i);
          }
        }
        if (!indices.length) {
          continue;
        }
        geometry.setIndex(indices);
        geometry.rotateX(-Math.PI / 2);
        geometry.rotateY(-Math.PI / 2);
        if (mesh.direct) {
          // Only the selected body and part contribute to camera framing.
          const bounds = new T.Box3();
          const point = new T.Vector3();
          for (const i of indices) {
            bounds.expandByPoint(
              point.fromBufferAttribute(geometry.getAttribute("position"), i),
            );
          }
          geometry.boundingBox = bounds;
        }
        group.add(new T.Mesh(geometry, materials));
      }
    }
    if (!group.children.length) {
      throw Error("No supported mesh parts");
    }
    return {
      group,
      dispose,
      animated: resources.some(
        (r) => r instanceof T.MeshPhysicalMaterial && r.iridescence > 0,
      ),
    };
  } catch (error) {
    dispose();
    throw error;
  }
}
export function mount(
  canvas: HTMLCanvasElement,
  report: (status: string) => void,
  showMotion: (available: boolean) => void,
) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
  });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.87;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(31, 1, 0.01, 40);
  const controls = new OrbitControls(camera, canvas);
  controls.minDistance = 0.18;
  controls.maxDistance = 9;
  const env = new RoomEnvironment(),
    pmrem = new T.PMREMGenerator(renderer);
  const room = pmrem.fromScene(env);
  scene.environment = room.texture;
  env.dispose();
  pmrem.dispose();
  const sun = new T.DirectionalLight(0xf1f8ff, 2.1),
    rim = new T.DirectionalLight(0x9edbff, 3);
  sun.position.set(-6, 4, 2.6);
  rim.position.set(1, 4, -2);
  const softbox = new T.DirectionalLight(0xf5fbff, 1);
  softbox.position.set(0, 5, 0.5);
  scene.add(sun, rim, softbox);
  const draw = () => renderer.render(scene, camera);
  const slots = new Map<
    number,
    { key: string; part?: Awaited<ReturnType<typeof piece>>; error?: string }
  >();
  let focus = -2,
    frame = true,
    body = false;
  function center() {
    const box = new T.Box3();
    for (const row of slots.values()) {
      if (row.part) {
        box.expandByObject(row.part.group);
      }
    }
    if (box.isEmpty()) {
      return;
    }
    const size = box.getSize(new T.Vector3());
    box.getCenter(controls.target);
    const distance =
      Math.max(size.y, size.x / camera.aspect) * 2.15 + size.z * 0.35;
    camera.position
      .copy(controls.target)
      .add(new T.Vector3(0.018, 0.04, distance).setLength(distance));
    controls.update();
    draw();
  }
  const time = new T.Uniform(0);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let animation = 0,
    last = 0,
    paused = false;
  function animate(now: number) {
    if (now - last >= 40) {
      time.value += Math.min(now - last, 100) / 1000;
      last = now;
      draw();
    }
    animation = requestAnimationFrame(animate);
  }
  function syncMotion() {
    cancelAnimationFrame(animation);
    const available =
      !reduced.matches && [...slots.values()].some((row) => row.part?.animated);
    showMotion(available);
    if (!paused && !document.hidden && available) {
      last = performance.now();
      animation = requestAnimationFrame(animate);
    }
  }
  reduced.addEventListener("change", syncMotion);
  document.addEventListener("visibilitychange", syncMotion);
  function refresh() {
    syncMotion();
    const rows = [...slots.values()];
    const count = rows.filter((r) => !r.part && !r.error).length;
    if (count) {
      report("Loading gear · " + count);
      return;
    }
    if (frame) {
      center();
      frame = false;
    }
    report(
      rows
        .map((r) => r.error)
        .filter(Boolean)
        .join(" · "),
    );
    draw();
  }
  function update(options: SceneOptions) {
    if (focus !== options.focus || body !== options.female) {
      body = options.female;
      focus = options.focus;
      frame = true;
    }
    softbox.intensity = options.light * 1.35;
    sun.intensity = options.light * 3.9;
    scene.environmentIntensity = options.light * 0.36;
    options.pieces.forEach((item, i) => {
      const key = [
        item.base,
        item.ornament,
        item.shader,
        options.female,
        options.guardian,
        options.version,
        focus === -1,
      ].join("/");
      const old = slots.get(i);
      const show = focus === -1 || focus === i;
      if (show && old?.key === key) {
        return;
      }
      if (old?.part) {
        scene.remove(old.part.group);
        old.part.dispose();
      }
      slots.delete(i);
      if (!show) {
        return;
      }
      const row: {
        key: string;
        part?: Awaited<ReturnType<typeof piece>>;
        error?: string;
      } = { key };
      slots.set(i, row);
      piece(
        item,
        options.female,
        options.version,
        focus === -1,
        options.guardian === 2,
        time,
      )
        .then((part) => {
          if (slots.get(i) !== row) {
            part.dispose();
            return;
          }
          row.part = part;
          scene.add(part.group);
          refresh();
        })
        .catch((e) => {
          if (slots.get(i) === row) {
            row.error =
              ["Helmet", "Arms", "Chest", "Legs", "Class"][i] +
              ": " +
              e.message;
            refresh();
          }
        });
    });
    refresh();
    draw();
  }
  const resize = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) {
      return;
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    center();
    draw();
  });
  resize.observe(canvas);
  controls.addEventListener("change", draw);
  return {
    update,
    center,
    pause(value: boolean) {
      paused = value;
      syncMotion();
    },
    snapshot() {
      const scale = renderer.getPixelRatio();
      renderer.setPixelRatio(
        Math.min(4096 / Math.max(canvas.clientWidth, canvas.clientHeight), 4),
      );
      draw();
      const a = document.createElement("a");
      a.href = canvas.toDataURL();
      a.download = "guardian.png";
      a.click();
      renderer.setPixelRatio(scale);
      draw();
    },
    dispose() {
      cancelAnimationFrame(animation);
      reduced.removeEventListener("change", syncMotion);
      document.removeEventListener("visibilitychange", syncMotion);
      resize.disconnect();
      controls.dispose();
      for (const row of slots.values()) {
        row.part?.dispose();
      }
      slots.clear();
      room.dispose();
      renderer.dispose();
    },
  };
}
