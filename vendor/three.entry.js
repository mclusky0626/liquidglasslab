// 여기 적은 것만 묶어 vendor/three.min.js를 만듭니다.
//   npm i three@0.187.0 esbuild
//   npx esbuild vendor/three.entry.js --bundle --minify --format=esm --target=es2022 --legal-comments=none --outfile=vendor/three.min.js
//   맨 윗줄에 버전과 라이선스를 알리는 주석을 다시 붙입니다.
export {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh,
  BufferGeometry, BufferAttribute, PlaneGeometry, BoxGeometry,
  MeshBasicMaterial, MeshStandardMaterial, MeshPhysicalMaterial,
  Color, Vector3, Matrix4, Quaternion, Euler, Box3,
  PMREMGenerator, TextureLoader, SRGBColorSpace, NeutralToneMapping,
  FrontSide, BackSide, DoubleSide,
} from 'three';
export { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
