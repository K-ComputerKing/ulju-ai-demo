import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';
import process from 'node:process';
import kakaoPlugin from './server/kakao.mjs';

export default defineConfig(({mode}) => ({
  plugins: [react(), kakaoPlugin(loadEnv(mode, process.cwd(), 'KAKAO_'))],
  server: {host:'localhost', port:5173, strictPort:true},
}));
