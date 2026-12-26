import {WebGLRenderer,Scene,PerspectiveCamera,Group,Mesh,MeshBasicMaterial,MeshStandardMaterial,ShaderMaterial,TubeGeometry,TorusGeometry,BoxGeometry,CatmullRomCurve3,Vector2,Vector3,Color,Raycaster,PMREMGenerator,WebGLRenderTarget,HalfFloatType,NeutralToneMapping,DirectionalLight,AdditiveBlending,DoubleSide,BackSide,BufferGeometry,BufferAttribute,Points,PointsMaterial} from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import gsap from 'gsap';import {ScrollTrigger} from 'gsap/ScrollTrigger';import {SplitText} from 'gsap/SplitText';
window.THREE={WebGLRenderer,Scene,PerspectiveCamera,Group,Mesh,MeshBasicMaterial,MeshStandardMaterial,ShaderMaterial,TubeGeometry,TorusGeometry,BoxGeometry,CatmullRomCurve3,Vector2,Vector3,Color,Raycaster,PMREMGenerator,WebGLRenderTarget,HalfFloatType,NeutralToneMapping,DirectionalLight,AdditiveBlending,DoubleSide,BackSide,BufferGeometry,BufferAttribute,Points,PointsMaterial,GLTFLoader,EffectComposer,RenderPass,UnrealBloomPass,OutputPass};
gsap.registerPlugin(ScrollTrigger,SplitText);Object.assign(window,{gsap,ScrollTrigger,SplitText});
