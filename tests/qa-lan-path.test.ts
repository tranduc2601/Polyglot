import test from 'node:test';
import assert from 'node:assert/strict';
import {publicQaPath} from '../scripts/qa-lan-path.js';
test('phone proxy allows UI/API assets and compiled dependencies without exposing private runtime files',()=>{
 for(const path of ['/','/src/main.tsx','/api/v1/status','/@vite/client','/audio/en/sample.wav'])assert.equal(publicQaPath(path,5199),true);
 assert.equal(publicQaPath('/@fs/D:/Desktop/t-i-2/outputs/polyglot-platform/.data/user-feedback-p10-vite/deps/react.js?v=a',5199),true);
 for(const path of ['/@fs/D:/Desktop/t-i-2/outputs/polyglot-platform/.data/core-qa-env.json','/@fs/D:/Desktop/t-i-2/outputs/polyglot-platform/.DATA/core-qa-env.json','/@fs/D:/Desktop/t-i-2/outputs/polyglot-platform/.data/local-lan-qa/server.pfx','/@fs/D:/Desktop/t-i-2/outputs/polyglot-platform/.data/user-feedback-p09-vite/deps/react.js','/@fs/D:/Desktop/t-i-2/outputs/polyglot-platform/.env','/.git/config','/%252edata/core-qa-env.json','/%00'])assert.equal(publicQaPath(path,5199),false,path);
});
