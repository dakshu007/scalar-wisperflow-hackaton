const listeners = { partialResults: new Set(), listeningState: new Set() }
export const log = []
export const emit = (name, data) => listeners[name].forEach((fn) => fn(data))
export let onStop = () => {}
export const setOnStop = (fn) => { onStop = fn }
export const SpeechRecognition = {
  addListener: async (name, fn) => { listeners[name].add(fn); return { remove: async () => listeners[name].delete(fn) } },
  start: async (o) => { log.push('start:' + JSON.stringify(o)) },
  stop: async () => { log.push('stop'); onStop() },
  available: async () => ({ available: true }),
  checkPermissions: async () => ({ speechRecognition: 'granted' }),
  requestPermissions: async () => ({ speechRecognition: 'granted' }),
}
export const count = () => listeners.partialResults.size + listeners.listeningState.size
