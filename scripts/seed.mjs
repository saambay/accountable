import { replaceData } from './lib/replace-data.mjs'

await replaceData({
  command: 'seed',
  warning: "This deletes everything in Accountable and loads the sample data. It can't be undone.",
  done: 'The sample data is back.',
})
