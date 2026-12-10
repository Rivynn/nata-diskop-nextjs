// @ts-ignore
import * as faceapi from 'face-api.js'

let loaded = false
let loadingPromise: Promise<void> | null = null

export async function loadFaceModels() {
  if (loaded) return
  if (loadingPromise) return loadingPromise

  loadingPromise = Promise.all([
    faceapi.nets.tinyFaceDetector.loadFromUri('/models'),
    faceapi.nets.ssdMobilenetv1.loadFromUri('/models'),
    faceapi.nets.faceLandmark68Net.loadFromUri('/models'),
    faceapi.nets.faceRecognitionNet.loadFromUri('/models')
  ])
    .then(() => {
      loaded = true
    })
    .finally(() => {
      loadingPromise = null
    })

  return loadingPromise
}

export async function detectFace(video: HTMLVideoElement) {
  return faceapi
    .detectSingleFace(
      video,
      new faceapi.TinyFaceDetectorOptions({
        inputSize: 416,
        scoreThreshold: 0.55
      })
    )
    .withFaceLandmarks()
    .withFaceDescriptor()
}

export async function detectAccurateFace(video: HTMLVideoElement) {
  return faceapi
    .detectSingleFace(
      video,
      new faceapi.SsdMobilenetv1Options({
        minConfidence: 0.65
      })
    )
    .withFaceLandmarks()
    .withFaceDescriptor()
}

export function normalizeDescriptorVector(vector: ArrayLike<number>): number[] {
  const arr: number[] = []
  let normSq = 0

  for (let i = 0; i < vector.length; i++) {
    const val = Number(vector[i])
    arr.push(Number.isFinite(val) ? val : 0)
    normSq += (Number.isFinite(val) ? val : 0) ** 2
  }

  const norm = Math.sqrt(normSq)
  if (norm <= 1e-8) return arr
  return arr.map(v => Number((v / norm).toFixed(6)))
}

export function averageAndNormalizeDescriptors(vectors: ArrayLike<number>[]): number[] {
  if (!vectors.length) return []
  const dim = vectors[0].length
  const sums = new Array<number>(dim).fill(0)

  for (const vec of vectors) {
    for (let i = 0; i < dim; i++) {
      sums[i] += Number(vec[i]) || 0
    }
  }

  const mean = sums.map(s => s / vectors.length)
  return normalizeDescriptorVector(mean)
}
