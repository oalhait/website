import * as THREE from "three";
import { buildBankGeometry, buildHillGeometry, buildRockGeometry, createRockLayout } from "./landscape-geometry.mjs";
import { pigmentMaterial, skyMaterial, mistMaterial } from "./shoreline-materials";

export function createLandscape() {
  const landscape = new THREE.Group();
  landscape.name = "Shoreline and distant hills";
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(220, 100), skyMaterial());
  sky.position.set(0, 25, -95);
  sky.renderOrder = -2;
  landscape.add(sky);

  const bank = new THREE.Mesh(buildBankGeometry(), pigmentMaterial("#65694c", false, true));
  bank.name = "Silt lip and moss bank";
  landscape.add(bank);

  for (let layer = 0; layer < 3; layer++) {
    landscape.add(new THREE.Mesh(buildHillGeometry(layer), pigmentMaterial(["#778376","#8c9788","#a0a796"][layer])));
  }

  const rockMaterial = pigmentMaterial("#51594b", false, true);
  for (const stone of createRockLayout()) {
    const rock = new THREE.Mesh(buildRockGeometry(stone), rockMaterial);
    rock.name = stone.hero ? "Emergent weathered rock" : "Shoreline stone";
    rock.position.set(stone.x, 0, stone.z);
    rock.rotation.y = stone.rotation;
    landscape.add(rock);
  }
  const mist = new THREE.Group();
  mist.name = "Low drifting mist";
  for (const [z,y,opacity] of [[-18,1.25,.12],[-35,2.1,.2],[-6,.5,.07]]) {
    const veil = new THREE.Mesh(new THREE.PlaneGeometry(85, 3.8), mistMaterial(opacity));
    veil.position.set(0,y,z);
    mist.add(veil);
  }
  landscape.add(mist);
  return { landscape, mist };
}
