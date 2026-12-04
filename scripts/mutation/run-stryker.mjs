import { Stryker } from '@stryker-mutator/core'

const RUN_EVERY_SPEC = {
  jest: { enableFindRelatedTests: false },
  vitest: { related: false },
}

/**
 * Runs Stryker and returns its mutants.
 *
 * Runners start only the specs that import a mutated file. When there are none, Stryker stops with
 * a configuration error; running every spec instead reports the mutants as what they are, uncovered.
 */
export const runStryker = async (options, config) => {
  try {
    return await new Stryker(options).runMutationTest()
  } catch (error) {
    if (!String(error).includes('No tests were executed')) throw error

    console.log('No spec imports the mutated code; running every spec to confirm.')
    const { testRunner } = config
    const runnerOptions = { ...config[testRunner], ...RUN_EVERY_SPEC[testRunner] }
    return new Stryker({ ...options, [testRunner]: runnerOptions }).runMutationTest()
  }
}
