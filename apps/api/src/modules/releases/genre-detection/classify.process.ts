import { hearGenres } from './hear-genres'

/**
 * Entry of the classifier child process: `classify.process.js <model> <audio> <start>...` prints
 * the genres it heard as a JSON array. Inference blocks its thread for seconds and holds about
 * 570 MB, so it runs apart from the worker and returns the memory by exiting.
 */
const [modelPath = '', audioPath = '', ...starts] = process.argv.slice(2)

hearGenres(modelPath, audioPath, starts.map(Number)).then(
  (genres) => process.stdout.write(JSON.stringify(genres)),
  (error: unknown) => {
    process.stderr.write(String(error))
    process.exitCode = 1
  },
)
