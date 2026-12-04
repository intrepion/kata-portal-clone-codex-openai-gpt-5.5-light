import {fileURLToPath} from 'node:url';
import base from '../../playwright.config.ts';
const baseURL='http://127.0.0.1:43861';
export default {
 ...base,testDir:process.env.SUDOKU_COVERAGE_CASES,outputDir:process.env.SUDOKU_COVERAGE_OUTPUT,
 webServer:{cwd:fileURLToPath(new URL('../../',import.meta.url)),
  command:'node node_modules/vite/bin/vite.js --config .github/coverage/vite.config.mjs',
  url:baseURL+'/app.html',reuseExistingServer:false},
 use:{...base.use,baseURL,browserName:'chromium'},
};
