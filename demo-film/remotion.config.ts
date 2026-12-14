import { Config } from '@remotion/cli/config';

// 1. Codec & Hardware Acceleration (R1 & NVENC)
Config.setCodec('h264');
Config.setHardwareAcceleration('required');
Config.setChromiumOpenGlRenderer('angle');

// 2. Video Quality, Bitrate & Pixel Format
Config.setVideoBitrate('50M');
Config.setPixelFormat('yuv420p');
Config.setScale(1);

// 3. Concurrency & Performance Optimization
Config.setConcurrency(6);
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(95);

// 4. Deterministic Frame Processing & Output Management
Config.setEveryNthFrame(1);
Config.setOverwriteOutput(true);
Config.setChromiumDisableWebSecurity(true);
