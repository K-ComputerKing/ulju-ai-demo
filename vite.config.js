import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';
import process from 'node:process';
import kakaoPlugin from './server/kakao.mjs';

export default defineConfig(({mode}) => ({
  plugins: [react(), kakaoPlugin({...loadEnv(mode, process.cwd(), 'KAKAO_'), KAKAO_PUBLIC_ORIGIN:'http://localhost:5173'})],
  server: {host:'localhost', port:5173, strictPort:true},
}));
