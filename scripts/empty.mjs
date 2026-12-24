import { replaceData } from './lib/replace-data.mjs'

await replaceData({
  command: 'empty',
  warning: "This deletes everything in Accountable and leaves it empty. It can't be undone.",
  done: 'Accountable is empty, and ready for your own records.',
})
