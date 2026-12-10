export function euclideanDistance(
  a: ArrayLike<number>,
  b: ArrayLike<number>
): number {
  if (!a.length || a.length !== b.length) return Infinity

  let sumSq = 0
  for (let i = 0; i < a.length; i++) {
    const diff = (Number(a[i]) || 0) - (Number(b[i]) || 0)
    sumSq += diff * diff
  }

  return Math.sqrt(sumSq)
}

export function findBestMatch(
  queryDescriptor: ArrayLike<number>,
  registeredDescriptors: number[][],
  threshold = 0.48
) {
  if (!registeredDescriptors.length || !queryDescriptor.length) {
    return {
      matched: false,
      distance: Infinity,
      index: -1,
      confidence: 0
    }
  }

  let bestDistance = Infinity
  let bestIndex = -1

  for (let index = 0; index < registeredDescriptors.length; index++) {
    const descriptor = registeredDescriptors[index]
    const distance = euclideanDistance(queryDescriptor, descriptor)
    if (distance < bestDistance) {
      bestDistance = distance
      bestIndex = index
    }
  }

  const confidence = Number(
    Math.max(0, Math.min(100, (1 - bestDistance) * 100)).toFixed(1)
  )

  return {
    matched: bestDistance <= threshold,
    distance: Number.isFinite(bestDistance) ? Number(bestDistance.toFixed(4)) : Infinity,
    index: bestIndex,
    confidence
  }
}
