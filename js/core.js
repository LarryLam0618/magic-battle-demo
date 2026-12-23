import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import RAPIER from 'https://cdn.jsdelivr.net/npm/@dimforge/rapier3d-compat@0.12.0/rapier.es.js';
import { HandLandmarker, FaceDetector, FilesetResolver, DrawingUtils } from 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs';

const BUNDLE_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs', FACE_URL = 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite';
const WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm';
const MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
const FACE_OPT = { baseOptions: { modelAssetPath: FACE_URL }, runningMode: 'VIDEO', minDetectionConfidence: 0.5 };
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);
const easeOut = (k) => 1 - Math.pow(1 - k, 3);
const AXIS_Y = new THREE.Vector3(0, 1, 0), AXIS_Z = new THREE.Vector3(0, 0, 1);
// graphics quality: remembered per browser; first visit guesses from the CPU core count
const QUALITY = (() => { try { const q = localStorage.getItem('mb_quality'); if (q === 'high' || q === 'medium') return q; } catch (e) {} return (navigator.hardwareConcurrency || 4) >= 8 ? 'high' : 'medium'; })();
const QF = QUALITY === 'high' ? 1 : 0.5;
// Developer tools (debug panel, window.__game test hooks) only with ?debug=1 in the address.
const DEBUG = new URLSearchParams(location.search).has('debug');

