'use client';
import React, { useEffect, useRef } from 'react';

// --- TYPES & INTERFACES ---
interface SplashCursorProps {
    SIM_RESOLUTION?: number;
    DYE_RESOLUTION?: number;
    CAPTURE_RESOLUTION?: number;
    DENSITY_DISSIPATION?: number;
    VELOCITY_DISSIPATION?: number;
    PRESSURE?: number;
    PRESSURE_ITERATIONS?: number;
    CURL?: number;
    SPLAT_RADIUS?: number;
    SPLAT_FORCE?: number;
    SHADING?: boolean;
    COLOR_UPDATE_SPEED?: number;
    BACK_COLOR?: { r: number; g: number; b: number };
    TRANSPARENT?: boolean;
}

export default function SplashCursor({
    SIM_RESOLUTION = 128,
    DYE_RESOLUTION = 1440,
    CAPTURE_RESOLUTION = 512,
    DENSITY_DISSIPATION = 3.5,
    VELOCITY_DISSIPATION = 2,
    PRESSURE = 0.1,
    PRESSURE_ITERATIONS = 20,
    CURL = 3,
    SPLAT_RADIUS = 0.2,
    SPLAT_FORCE = 6000,
    SHADING = true,
    COLOR_UPDATE_SPEED = 10,
    BACK_COLOR = { r: 0.5, g: 0, b: 0 },
    TRANSPARENT = true
}: SplashCursorProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        // --- 1. CORE STATE ---
        let isActive = true; // Cờ kiểm soát để dừng loop khi unmount/ẩn tab
        let animationFrameId: number;
        let lastUpdateTime = Date.now();
        let colorUpdateTimer = 0.0;

        // Cấu hình (Copy từ code gốc)
        const config = {
            SIM_RESOLUTION, DYE_RESOLUTION, CAPTURE_RESOLUTION,
            DENSITY_DISSIPATION, VELOCITY_DISSIPATION, PRESSURE,
            PRESSURE_ITERATIONS, CURL, SPLAT_RADIUS, SPLAT_FORCE,
            SHADING, COLOR_UPDATE_SPEED, PAUSED: false,
            BACK_COLOR, TRANSPARENT
        };

        // Pointer Prototype
        function pointerPrototype() {
            return {
                id: -1,
                texcoordX: 0, texcoordY: 0,
                prevTexcoordX: 0, prevTexcoordY: 0,
                deltaX: 0, deltaY: 0,
                down: false, moved: false,
                color: { r: 0, g: 0, b: 0 } // Fix: JS gốc dùng mảng, nhưng logic màu lại trả về object. Ta dùng object cho chuẩn.
            };
        }

        const pointers = [pointerPrototype()];

        // --- 2. WEBGL CONTEXT SETUP ---
        // Sử dụng 'any' để bỏ qua các lỗi type checking khắt khe của TS với WebGL cũ
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        let gl: any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        let ext: any;

        function getWebGLContext(canvas: HTMLCanvasElement) {
            const params = { alpha: true, depth: false, stencil: false, antialias: false, preserveDrawingBuffer: false };

            // Thử lấy WebGL2
            let context = canvas.getContext('webgl2', params);
            const isWebGL2 = !!context;

            // Fallback WebGL1
            if (!context) context = canvas.getContext('webgl', params) || (canvas.getContext('experimental-webgl', params) as any);

            let halfFloat;
            let supportLinearFiltering;

            if (isWebGL2) {
                context?.getExtension('EXT_color_buffer_float');
                supportLinearFiltering = context?.getExtension('OES_texture_float_linear');
            } else {
                halfFloat = context?.getExtension('OES_texture_half_float');
                supportLinearFiltering = context?.getExtension('OES_texture_half_float_linear');
            }

            context?.clearColor(0.0, 0.0, 0.0, 1.0);

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const halfFloatTexType = isWebGL2 ? (context as any).HALF_FLOAT : (halfFloat?.HALF_FLOAT_OES || 0);

            let formatRGBA, formatRG, formatR;

            // Logic lấy format (giữ nguyên logic gốc)
            if (isWebGL2) {
                formatRGBA = getSupportedFormat(context, (context as any).RGBA16F, (context as any).RGBA, halfFloatTexType);
                formatRG = getSupportedFormat(context, (context as any).RG16F, (context as any).RG, halfFloatTexType);
                formatR = getSupportedFormat(context, (context as any).R16F, (context as any).RED, halfFloatTexType);
            } else {
                formatRGBA = getSupportedFormat(context, (context as any).RGBA, (context as any).RGBA, halfFloatTexType);
                formatRG = getSupportedFormat(context, (context as any).RGBA, (context as any).RGBA, halfFloatTexType);
                formatR = getSupportedFormat(context, (context as any).RGBA, (context as any).RGBA, halfFloatTexType);
            }

            return {
                gl: context,
                ext: { formatRGBA, formatRG, formatR, halfFloatTexType, supportLinearFiltering }
            };
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        function getSupportedFormat(gl: any, internalFormat: number, format: number, type: number) {
            if (!supportRenderTextureFormat(gl, internalFormat, format, type)) {
                switch (internalFormat) {
                    case gl.R16F: return getSupportedFormat(gl, gl.RG16F, gl.RG, type);
                    case gl.RG16F: return getSupportedFormat(gl, gl.RGBA16F, gl.RGBA, type);
                    default: return null;
                }
            }
            return { internalFormat, format };
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        function supportRenderTextureFormat(gl: any, internalFormat: number, format: number, type: number) {
            const texture = gl.createTexture();
            gl.bindTexture(gl.TEXTURE_2D, texture);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, 4, 4, 0, format, type, null);
            const fbo = gl.createFramebuffer();
            gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
            const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
            return status === gl.FRAMEBUFFER_COMPLETE;
        }

        // Init WebGL Context
        const ctx = getWebGLContext(canvas);
        if (!ctx.gl || !ctx.ext) return;
        gl = ctx.gl;
        ext = ctx.ext;

        if (!ext.supportLinearFiltering) {
            config.DYE_RESOLUTION = 256;
            config.SHADING = false;
        }

        // --- 3. HELPER FUNCTIONS (Factory Pattern thay thế Class) ---

        // Thay thế class Material
        function createMaterial(vertexShader: WebGLShader, fragmentShaderSource: string) {
            const programs: Record<number, WebGLProgram> = {};
            let activeProgram: WebGLProgram | null = null;
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            let uniforms: any = [];

            return {
                setKeywords(keywords: string[]) {
                    let hash = 0;
                    for (let i = 0; i < keywords.length; i++) hash += (hash << 5) - hash + keywords[i].charCodeAt(0);
                    let program = programs[hash];
                    if (program == null) {
                        const fragmentShader = compileShader(gl.FRAGMENT_SHADER, fragmentShaderSource, keywords);
                        program = createProgram(vertexShader, fragmentShader!)!;
                        programs[hash] = program;
                    }
                    if (program === activeProgram) return;
                    uniforms = getUniforms(program);
                    activeProgram = program;
                },
                bind() { gl.useProgram(activeProgram); },
                get uniforms() { return uniforms; }
            };
        }

        // Thay thế class Program
        function createProgramWrapper(vertexShader: WebGLShader, fragmentShader: WebGLShader) {
            const program = createProgram(vertexShader, fragmentShader);
            const uniforms = getUniforms(program!);
            return {
                program, uniforms,
                bind: () => { gl.useProgram(program); }
            };
        }

        function createProgram(vertexShader: WebGLShader, fragmentShader: WebGLShader) {
            const program = gl.createProgram();
            gl.attachShader(program, vertexShader);
            gl.attachShader(program, fragmentShader);
            gl.linkProgram(program);
            if (!gl.getProgramParameter(program, gl.LINK_STATUS)) console.trace(gl.getProgramInfoLog(program));
            return program;
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        function getUniforms(program: WebGLProgram) {
            const uniforms: any = {};
            const uniformCount = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
            for (let i = 0; i < uniformCount; i++) {
                const uniformName = gl.getActiveUniform(program, i).name;
                uniforms[uniformName] = gl.getUniformLocation(program, uniformName);
            }
            return uniforms;
        }

        function compileShader(type: number, source: string, keywords?: string[]) {
            source = addKeywords(source, keywords);
            const shader = gl.createShader(type);
            gl.shaderSource(shader, source);
            gl.compileShader(shader);
            if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.trace(gl.getShaderInfoLog(shader));
            return shader;
        }

        function addKeywords(source: string, keywords?: string[]) {
            if (!keywords) return source;
            let keywordsString = '';
            keywords.forEach(kw => keywordsString += '#define ' + kw + '\n');
            return keywordsString + source;
        }

        // --- 4. SHADER SOURCES (Giữ nguyên gốc) ---
        const baseVertexShader = compileShader(gl.VERTEX_SHADER, `
            precision highp float; attribute vec2 aPosition; varying vec2 vUv;
            varying vec2 vL; varying vec2 vR; varying vec2 vT; varying vec2 vB;
            uniform vec2 texelSize;
            void main () {
                vUv = aPosition * 0.5 + 0.5;
                vL = vUv - vec2(texelSize.x, 0.0); vR = vUv + vec2(texelSize.x, 0.0);
                vT = vUv + vec2(0.0, texelSize.y); vB = vUv - vec2(0.0, texelSize.y);
                gl_Position = vec4(aPosition, 0.0, 1.0);
            }
        `);

        const copyShader = compileShader(gl.FRAGMENT_SHADER, `
            precision mediump float; precision mediump sampler2D; varying highp vec2 vUv; uniform sampler2D uTexture;
            void main () { gl_FragColor = texture2D(uTexture, vUv); }
        `);

        const clearShader = compileShader(gl.FRAGMENT_SHADER, `
            precision mediump float; precision mediump sampler2D; varying highp vec2 vUv; uniform sampler2D uTexture; uniform float value;
            void main () { gl_FragColor = value * texture2D(uTexture, vUv); }
        `);

        const displayShaderSource = `
            precision highp float; precision highp sampler2D; varying vec2 vUv;
            varying vec2 vL; varying vec2 vR; varying vec2 vT; varying vec2 vB;
            uniform sampler2D uTexture; uniform sampler2D uDithering; uniform vec2 ditherScale; uniform vec2 texelSize;
            vec3 linearToGamma (vec3 color) { color = max(color, vec3(0)); return max(1.055 * pow(color, vec3(0.416666667)) - 0.055, vec3(0)); }
            void main () {
                vec3 c = texture2D(uTexture, vUv).rgb;
                #ifdef SHADING
                    vec3 lc = texture2D(uTexture, vL).rgb; vec3 rc = texture2D(uTexture, vR).rgb;
                    vec3 tc = texture2D(uTexture, vT).rgb; vec3 bc = texture2D(uTexture, vB).rgb;
                    float dx = length(rc) - length(lc); float dy = length(tc) - length(bc);
                    vec3 n = normalize(vec3(dx, dy, length(texelSize)));
                    vec3 l = vec3(0.0, 0.0, 1.0);
                    float diffuse = clamp(dot(n, l) + 0.7, 0.7, 1.0);
                    c *= diffuse;
                #endif
                float a = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c, a);
            }
        `;

        const splatShader = compileShader(gl.FRAGMENT_SHADER, `
            precision highp float; precision highp sampler2D; varying vec2 vUv;
            uniform sampler2D uTarget; uniform float aspectRatio; uniform vec3 color; uniform vec2 point; uniform float radius;
            void main () {
                vec2 p = vUv - point.xy; p.x *= aspectRatio;
                vec3 splat = exp(-dot(p, p) / radius) * color;
                vec3 base = texture2D(uTarget, vUv).xyz;
                gl_FragColor = vec4(base + splat, 1.0);
            }
        `);

        const advectionShader = compileShader(gl.FRAGMENT_SHADER, `
            precision highp float; precision highp sampler2D; varying vec2 vUv;
            uniform sampler2D uVelocity; uniform sampler2D uSource;
            uniform vec2 texelSize; uniform vec2 dyeTexelSize; uniform float dt; uniform float dissipation;
            vec4 bilerp (sampler2D sam, vec2 uv, vec2 tsize) {
                vec2 st = uv / tsize - 0.5; vec2 iuv = floor(st); vec2 fuv = fract(st);
                vec4 a = texture2D(sam, (iuv + vec2(0.5, 0.5)) * tsize); vec4 b = texture2D(sam, (iuv + vec2(1.5, 0.5)) * tsize);
                vec4 c = texture2D(sam, (iuv + vec2(0.5, 1.5)) * tsize); vec4 d = texture2D(sam, (iuv + vec2(1.5, 1.5)) * tsize);
                return mix(mix(a, b, fuv.x), mix(c, d, fuv.x), fuv.y);
            }
            void main () {
                #ifdef MANUAL_FILTERING
                    vec2 coord = vUv - dt * bilerp(uVelocity, vUv, texelSize).xy * texelSize;
                    vec4 result = bilerp(uSource, coord, dyeTexelSize);
                #else
                    vec2 coord = vUv - dt * texture2D(uVelocity, vUv).xy * texelSize;
                    vec4 result = texture2D(uSource, coord);
                #endif
                float decay = 1.0 + dissipation * dt; gl_FragColor = result / decay;
            }
        `, ext.supportLinearFiltering ? null : ['MANUAL_FILTERING']);

        const divergenceShader = compileShader(gl.FRAGMENT_SHADER, `
            precision mediump float; precision mediump sampler2D; varying highp vec2 vUv;
            varying highp vec2 vL; varying highp vec2 vR; varying highp vec2 vT; varying highp vec2 vB;
            uniform sampler2D uVelocity;
            void main () {
                float L = texture2D(uVelocity, vL).x; float R = texture2D(uVelocity, vR).x;
                float T = texture2D(uVelocity, vT).y; float B = texture2D(uVelocity, vB).y;
                vec2 C = texture2D(uVelocity, vUv).xy;
                if (vL.x < 0.0) { L = -C.x; } if (vR.x > 1.0) { R = -C.x; }
                if (vT.y > 1.0) { T = -C.y; } if (vB.y < 0.0) { B = -C.y; }
                float div = 0.5 * (R - L + T - B); gl_FragColor = vec4(div, 0.0, 0.0, 1.0);
            }
        `);

        const curlShader = compileShader(gl.FRAGMENT_SHADER, `
            precision mediump float; precision mediump sampler2D; varying highp vec2 vUv;
            varying highp vec2 vL; varying highp vec2 vR; varying highp vec2 vT; varying highp vec2 vB;
            uniform sampler2D uVelocity;
            void main () {
                float L = texture2D(uVelocity, vL).y; float R = texture2D(uVelocity, vR).y;
                float T = texture2D(uVelocity, vT).x; float B = texture2D(uVelocity, vB).x;
                float vorticity = R - L - T + B; gl_FragColor = vec4(0.5 * vorticity, 0.0, 0.0, 1.0);
            }
        `);

        const vorticityShader = compileShader(gl.FRAGMENT_SHADER, `
            precision highp float; precision highp sampler2D; varying vec2 vUv;
            varying vec2 vL; varying vec2 vR; varying vec2 vT; varying vec2 vB;
            uniform sampler2D uVelocity; uniform sampler2D uCurl; uniform float curl; uniform float dt;
            void main () {
                float L = texture2D(uCurl, vL).x; float R = texture2D(uCurl, vR).x;
                float T = texture2D(uCurl, vT).x; float B = texture2D(uCurl, vB).x;
                float C = texture2D(uCurl, vUv).x;
                vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
                force /= length(force) + 0.0001; force *= curl * C; force.y *= -1.0;
                vec2 velocity = texture2D(uVelocity, vUv).xy;
                velocity += force * dt; velocity = min(max(velocity, -1000.0), 1000.0);
                gl_FragColor = vec4(velocity, 0.0, 1.0);
            }
        `);

        const pressureShader = compileShader(gl.FRAGMENT_SHADER, `
            precision mediump float; precision mediump sampler2D; varying highp vec2 vUv;
            varying highp vec2 vL; varying highp vec2 vR; varying highp vec2 vT; varying highp vec2 vB;
            uniform sampler2D uPressure; uniform sampler2D uDivergence;
            void main () {
                float L = texture2D(uPressure, vL).x; float R = texture2D(uPressure, vR).x;
                float T = texture2D(uPressure, vT).x; float B = texture2D(uPressure, vB).x;
                float C = texture2D(uPressure, vUv).x; float divergence = texture2D(uDivergence, vUv).x;
                float pressure = (L + R + B + T - divergence) * 0.25;
                gl_FragColor = vec4(pressure, 0.0, 0.0, 1.0);
            }
        `);

        const gradientSubtractShader = compileShader(gl.FRAGMENT_SHADER, `
            precision mediump float; precision mediump sampler2D; varying highp vec2 vUv;
            varying highp vec2 vL; varying highp vec2 vR; varying highp vec2 vT; varying highp vec2 vB;
            uniform sampler2D uPressure; uniform sampler2D uVelocity;
            void main () {
                float L = texture2D(uPressure, vL).x; float R = texture2D(uPressure, vR).x;
                float T = texture2D(uPressure, vT).x; float B = texture2D(uPressure, vB).x;
                vec2 velocity = texture2D(uVelocity, vUv).xy;
                velocity.xy -= vec2(R - L, T - B);
                gl_FragColor = vec4(velocity, 0.0, 1.0);
            }
        `);

        const blit = (() => {
            const buffer = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
            gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, -1, 1, 1, 1, 1, -1]), gl.STATIC_DRAW);
            const elemBuffer = gl.createBuffer();
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, elemBuffer);
            gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([0, 1, 2, 0, 2, 3]), gl.STATIC_DRAW);
            gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
            gl.enableVertexAttribArray(0);

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            return (target: any, clear = false) => {
                if (target == null) {
                    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
                    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
                } else {
                    gl.viewport(0, 0, target.width, target.height);
                    gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
                }
                if (clear) {
                    gl.clearColor(0.0, 0.0, 0.0, 1.0);
                    gl.clear(gl.COLOR_BUFFER_BIT);
                }
                gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
            };
        })();

        // --- 5. INITIALIZATION ---
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        let dye: any, velocity: any, divergence: any, curl: any, pressure: any;

        const copyProgram = createProgramWrapper(baseVertexShader!, copyShader!);
        const clearProgram = createProgramWrapper(baseVertexShader!, clearShader!);
        const splatProgram = createProgramWrapper(baseVertexShader!, splatShader!);
        const advectionProgram = createProgramWrapper(baseVertexShader!, advectionShader!);
        const divergenceProgram = createProgramWrapper(baseVertexShader!, divergenceShader!);
        const curlProgram = createProgramWrapper(baseVertexShader!, curlShader!);
        const vorticityProgram = createProgramWrapper(baseVertexShader!, vorticityShader!);
        const pressureProgram = createProgramWrapper(baseVertexShader!, pressureShader!);
        const gradienSubtractProgram = createProgramWrapper(baseVertexShader!, gradientSubtractShader!);
        const displayMaterial = createMaterial(baseVertexShader!, displayShaderSource);

        function initFramebuffers() {
            const simRes = getResolution(config.SIM_RESOLUTION);
            const dyeRes = getResolution(config.DYE_RESOLUTION);
            const texType = ext.halfFloatTexType;
            const rgba = ext.formatRGBA;
            const rg = ext.formatRG;
            const r = ext.formatR;
            const filtering = ext.supportLinearFiltering ? gl.LINEAR : gl.NEAREST;
            gl.disable(gl.BLEND);

            if (!dye) dye = createDoubleFBO(dyeRes.width, dyeRes.height, rgba.internalFormat, rgba.format, texType, filtering);
            else dye = resizeDoubleFBO(dye, dyeRes.width, dyeRes.height, rgba.internalFormat, rgba.format, texType, filtering);

            if (!velocity) velocity = createDoubleFBO(simRes.width, simRes.height, rg.internalFormat, rg.format, texType, filtering);
            else velocity = resizeDoubleFBO(velocity, simRes.width, simRes.height, rg.internalFormat, rg.format, texType, filtering);

            divergence = createFBO(simRes.width, simRes.height, r.internalFormat, r.format, texType, gl.NEAREST);
            curl = createFBO(simRes.width, simRes.height, r.internalFormat, r.format, texType, gl.NEAREST);
            pressure = createDoubleFBO(simRes.width, simRes.height, r.internalFormat, r.format, texType, gl.NEAREST);
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        function createFBO(w: number, h: number, internalFormat: number, format: number, type: number, param: number) {
            gl.activeTexture(gl.TEXTURE0);
            const texture = gl.createTexture();
            gl.bindTexture(gl.TEXTURE_2D, texture);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, param);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, param);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, w, h, 0, format, type, null);
            const fbo = gl.createFramebuffer();
            gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
            gl.viewport(0, 0, w, h);
            gl.clear(gl.COLOR_BUFFER_BIT);
            return { texture, fbo, width: w, height: h, attach(id: number) { gl.activeTexture(gl.TEXTURE0 + id); gl.bindTexture(gl.TEXTURE_2D, texture); return id; } };
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        function createDoubleFBO(w: number, h: number, internalFormat: number, format: number, type: number, param: number) {
            let fbo1 = createFBO(w, h, internalFormat, format, type, param);
            let fbo2 = createFBO(w, h, internalFormat, format, type, param);
            return {
                width: w, height: h, texelSizeX: 1.0 / w, texelSizeY: 1.0 / h,
                get read() { return fbo1; }, set read(value) { fbo1 = value; },
                get write() { return fbo2; }, set write(value) { fbo2 = value; },
                swap() { const temp = fbo1; fbo1 = fbo2; fbo2 = temp; }
            };
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        function resizeFBO(target: any, w: number, h: number, internalFormat: number, format: number, type: number, param: number) {
            const newFBO = createFBO(w, h, internalFormat, format, type, param);
            gl.useProgram(copyProgram.program);
            gl.uniform1i(copyProgram.uniforms.uTexture, target.attach(0));
            blit(newFBO);
            return newFBO;
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        function resizeDoubleFBO(target: any, w: number, h: number, internalFormat: number, format: number, type: number, param: number) {
            if (target.width === w && target.height === h) return target;
            target.read = resizeFBO(target.read, w, h, internalFormat, format, type, param);
            target.write = createFBO(w, h, internalFormat, format, type, param);
            target.width = w; target.height = h;
            target.texelSizeX = 1.0 / w; target.texelSizeY = 1.0 / h;
            return target;
        }

        function updateKeywords() {
            const displayKeywords = [];
            if (config.SHADING) displayKeywords.push('SHADING');
            displayMaterial.setKeywords(displayKeywords);
        }

        updateKeywords();
        initFramebuffers();

        // --- 6. ANIMATION LOOP WITH PERFORMANCE OPTIMIZATION ---

        function updateFrame() {
            // STOP loop nếu component unmounted hoặc tab ẩn
            if (!isActive) return;

            const dt = calcDeltaTime();
            if (resizeCanvas()) initFramebuffers();
            updateColors(dt);
            applyInputs();
            step(dt);
            render(null);

            // Loop tiếp theo
            animationFrameId = requestAnimationFrame(updateFrame);
        }

        function calcDeltaTime() {
            const now = Date.now();
            let dt = (now - lastUpdateTime) / 1000;
            dt = Math.min(dt, 0.016666);
            lastUpdateTime = now;
            return dt;
        }

        function resizeCanvas() {
            const width = scaleByPixelRatio(canvas!.clientWidth);
            const height = scaleByPixelRatio(canvas!.clientHeight);
            if (canvas!.width !== width || canvas!.height !== height) {
                canvas!.width = width;
                canvas!.height = height;
                return true;
            }
            return false;
        }

        function updateColors(dt: number) {
            if (!config.COLOR_UPDATE_SPEED) return;
            colorUpdateTimer += dt * config.COLOR_UPDATE_SPEED;
            if (colorUpdateTimer >= 1) {
                colorUpdateTimer = wrap(colorUpdateTimer, 0, 1);
                pointers.forEach(p => {
                    p.color = generateColor();
                });
            }
        }

        function applyInputs() {
            pointers.forEach(p => {
                if (p.moved) {
                    p.moved = false;
                    splatPointer(p);
                }
            });
        }

        function step(dt: number) {
            gl.disable(gl.BLEND);

            gl.useProgram(curlProgram.program);
            gl.uniform2f(curlProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
            gl.uniform1i(curlProgram.uniforms.uVelocity, velocity.read.attach(0));
            blit(curl);

            gl.useProgram(vorticityProgram.program);
            gl.uniform2f(vorticityProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
            gl.uniform1i(vorticityProgram.uniforms.uVelocity, velocity.read.attach(0));
            gl.uniform1i(vorticityProgram.uniforms.uCurl, curl.attach(1));
            gl.uniform1f(vorticityProgram.uniforms.curl, config.CURL);
            gl.uniform1f(vorticityProgram.uniforms.dt, dt);
            blit(velocity.write);
            velocity.swap();

            gl.useProgram(divergenceProgram.program);
            gl.uniform2f(divergenceProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
            gl.uniform1i(divergenceProgram.uniforms.uVelocity, velocity.read.attach(0));
            blit(divergence);

            gl.useProgram(clearProgram.program);
            gl.uniform1i(clearProgram.uniforms.uTexture, pressure.read.attach(0));
            gl.uniform1f(clearProgram.uniforms.value, config.PRESSURE);
            blit(pressure.write);
            pressure.swap();

            gl.useProgram(pressureProgram.program);
            gl.uniform2f(pressureProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
            gl.uniform1i(pressureProgram.uniforms.uDivergence, divergence.attach(0));
            for (let i = 0; i < config.PRESSURE_ITERATIONS; i++) {
                gl.uniform1i(pressureProgram.uniforms.uPressure, pressure.read.attach(1));
                blit(pressure.write);
                pressure.swap();
            }

            gl.useProgram(gradienSubtractProgram.program);
            gl.uniform2f(gradienSubtractProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
            gl.uniform1i(gradienSubtractProgram.uniforms.uPressure, pressure.read.attach(0));
            gl.uniform1i(gradienSubtractProgram.uniforms.uVelocity, velocity.read.attach(1));
            blit(velocity.write);
            velocity.swap();

            gl.useProgram(advectionProgram.program);
            gl.uniform2f(advectionProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
            if (!ext.supportLinearFiltering) gl.uniform2f(advectionProgram.uniforms.dyeTexelSize, velocity.texelSizeX, velocity.texelSizeY);
            const velocityId = velocity.read.attach(0);
            gl.uniform1i(advectionProgram.uniforms.uVelocity, velocityId);
            gl.uniform1i(advectionProgram.uniforms.uSource, velocityId);
            gl.uniform1f(advectionProgram.uniforms.dt, dt);
            gl.uniform1f(advectionProgram.uniforms.dissipation, config.VELOCITY_DISSIPATION);
            blit(velocity.write);
            velocity.swap();

            if (!ext.supportLinearFiltering) gl.uniform2f(advectionProgram.uniforms.dyeTexelSize, dye.texelSizeX, dye.texelSizeY);
            gl.uniform1i(advectionProgram.uniforms.uVelocity, velocity.read.attach(0));
            gl.uniform1i(advectionProgram.uniforms.uSource, dye.read.attach(1));
            gl.uniform1f(advectionProgram.uniforms.dissipation, config.DENSITY_DISSIPATION);
            blit(dye.write);
            dye.swap();
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        function render(target: any) {
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            gl.enable(gl.BLEND);
            drawDisplay(target);
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        function drawDisplay(target: any) {
            const width = target == null ? gl.drawingBufferWidth : target.width;
            const height = target == null ? gl.drawingBufferHeight : target.height;
            displayMaterial.bind();
            if (config.SHADING) gl.uniform2f(displayMaterial.uniforms.texelSize, 1.0 / width, 1.0 / height);
            gl.uniform1i(displayMaterial.uniforms.uTexture, dye.read.attach(0));
            blit(target);
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        function splatPointer(pointer: any) {
            const dx = pointer.deltaX * config.SPLAT_FORCE;
            const dy = pointer.deltaY * config.SPLAT_FORCE;
            splat(pointer.texcoordX, pointer.texcoordY, dx, dy, pointer.color);
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        function clickSplat(pointer: any) {
            const color = generateColor();
            color.r *= 10.0; color.g *= 10.0; color.b *= 10.0;
            const dx = 10 * (Math.random() - 0.5);
            const dy = 30 * (Math.random() - 0.5);
            splat(pointer.texcoordX, pointer.texcoordY, dx, dy, color);
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        function splat(x: number, y: number, dx: number, dy: number, color: any) {
            gl.useProgram(splatProgram.program);
            gl.uniform1i(splatProgram.uniforms.uTarget, velocity.read.attach(0));
            gl.uniform1f(splatProgram.uniforms.aspectRatio, canvas!.width / canvas!.height);
            gl.uniform2f(splatProgram.uniforms.point, x, y);
            gl.uniform3f(splatProgram.uniforms.color, dx, dy, 0.0);
            gl.uniform1f(splatProgram.uniforms.radius, correctRadius(config.SPLAT_RADIUS / 100.0));
            blit(velocity.write);
            velocity.swap();

            gl.uniform1i(splatProgram.uniforms.uTarget, dye.read.attach(0));
            gl.uniform3f(splatProgram.uniforms.color, color.r, color.g, color.b);
            blit(dye.write);
            dye.swap();
        }

        function correctRadius(radius: number) {
            const aspectRatio = canvas!.width / canvas!.height;
            if (aspectRatio > 1) radius *= aspectRatio;
            return radius;
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        function updatePointerDownData(pointer: any, id: number, posX: number, posY: number) {
            pointer.id = id;
            pointer.down = true;
            pointer.moved = false;
            pointer.texcoordX = posX / canvas!.width;
            pointer.texcoordY = 1.0 - posY / canvas!.height;
            pointer.prevTexcoordX = pointer.texcoordX;
            pointer.prevTexcoordY = pointer.texcoordY;
            pointer.deltaX = 0; pointer.deltaY = 0;
            pointer.color = generateColor();
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        function updatePointerMoveData(pointer: any, posX: number, posY: number, color: any) {
            pointer.prevTexcoordX = pointer.texcoordX;
            pointer.prevTexcoordY = pointer.texcoordY;
            pointer.texcoordX = posX / canvas!.width;
            pointer.texcoordY = 1.0 - posY / canvas!.height;
            pointer.deltaX = correctDeltaX(pointer.texcoordX - pointer.prevTexcoordX);
            pointer.deltaY = correctDeltaY(pointer.texcoordY - pointer.prevTexcoordY);
            pointer.moved = Math.abs(pointer.deltaX) > 0 || Math.abs(pointer.deltaY) > 0;
            pointer.color = color;
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        function updatePointerUpData(pointer: any) {
            pointer.down = false;
        }

        function correctDeltaX(delta: number) {
            const aspectRatio = canvas!.width / canvas!.height;
            if (aspectRatio < 1) delta *= aspectRatio;
            return delta;
        }

        function correctDeltaY(delta: number) {
            const aspectRatio = canvas!.width / canvas!.height;
            if (aspectRatio > 1) delta /= aspectRatio;
            return delta;
        }

        function generateColor() {
            const c = HSVtoRGB(Math.random(), 1.0, 1.0);
            c.r *= 0.15; c.g *= 0.15; c.b *= 0.15;
            return c;
        }

        function HSVtoRGB(h: number, s: number, v: number) {
            let r, g, b;
            const i = Math.floor(h * 6);
            const f = h * 6 - i;
            const p = v * (1 - s);
            const q = v * (1 - f * s);
            const t = v * (1 - (1 - f) * s);
            switch (i % 6) {
                case 0: r = v; g = t; b = p; break;
                case 1: r = q; g = v; b = p; break;
                case 2: r = p; g = v; b = t; break;
                case 3: r = p; g = q; b = v; break;
                case 4: r = t; g = p; b = v; break;
                case 5: r = v; g = p; b = q; break;
                default: r = 0; g = 0; b = 0; break;
            }
            return { r, g, b };
        }

        function wrap(value: number, min: number, max: number) {
            const range = max - min;
            if (range === 0) return min;
            return ((value - min) % range) + min;
        }

        function getResolution(resolution: number) {
            let aspectRatio = gl.drawingBufferWidth / gl.drawingBufferHeight;
            if (aspectRatio < 1) aspectRatio = 1.0 / aspectRatio;
            const min = Math.round(resolution);
            const max = Math.round(resolution * aspectRatio);
            if (gl.drawingBufferWidth > gl.drawingBufferHeight) return { width: max, height: min };
            else return { width: min, height: max };
        }

        function scaleByPixelRatio(input: number) {
            const pixelRatio = window.devicePixelRatio || 1;
            return Math.floor(input * pixelRatio);
        }

        // --- HANDLERS ---
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        function handleMouseDown(e: any) {
            const pointer = pointers[0];
            const posX = scaleByPixelRatio(e.clientX);
            const posY = scaleByPixelRatio(e.clientY);
            updatePointerDownData(pointer, -1, posX, posY);
            clickSplat(pointer);
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        function handleMouseMove(e: any) {
            const pointer = pointers[0];
            const posX = scaleByPixelRatio(e.clientX);
            const posY = scaleByPixelRatio(e.clientY);
            updatePointerMoveData(pointer, posX, posY, pointer.color);
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        function handleTouchStart(e: any) {
            const touches = e.targetTouches;
            const pointer = pointers[0];
            for (let i = 0; i < touches.length; i++) {
                const posX = scaleByPixelRatio(touches[i].clientX);
                const posY = scaleByPixelRatio(touches[i].clientY);
                updatePointerDownData(pointer, touches[i].identifier, posX, posY);
            }
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        function handleTouchMove(e: any) {
            const touches = e.targetTouches;
            const pointer = pointers[0];
            for (let i = 0; i < touches.length; i++) {
                const posX = scaleByPixelRatio(touches[i].clientX);
                const posY = scaleByPixelRatio(touches[i].clientY);
                updatePointerMoveData(pointer, posX, posY, pointer.color);
            }
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        function handleTouchEnd(e: any) {
            const touches = e.changedTouches;
            const pointer = pointers[0];
            for (let i = 0; i < touches.length; i++) {
                updatePointerUpData(pointer);
            }
        }

        // --- LISTENERS ---
        window.addEventListener('mousedown', handleMouseDown);
        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('touchstart', handleTouchStart);
        window.addEventListener('touchmove', handleTouchMove);
        window.addEventListener('touchend', handleTouchEnd);

        // --- OPTIMIZATION: VISIBILITY ---
        // Tự động dừng Loop khi ẩn tab
        const handleVisibilityChange = () => {
            if (document.hidden) {
                isActive = false;
            } else {
                isActive = true;
                lastUpdateTime = Date.now();
                updateFrame();
            }
        };
        document.addEventListener('visibilitychange', handleVisibilityChange);

        // Bắt đầu chạy
        updateFrame();

        // --- CLEANUP ---
        return () => {
            isActive = false; // Dừng loop ngay lập tức
            if (animationFrameId) cancelAnimationFrame(animationFrameId);

            // Gỡ bỏ toàn bộ event listener
            window.removeEventListener('mousedown', handleMouseDown);
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('touchstart', handleTouchStart);
            window.removeEventListener('touchmove', handleTouchMove);
            window.removeEventListener('touchend', handleTouchEnd);
            document.removeEventListener('visibilitychange', handleVisibilityChange);
        };
    }, [SIM_RESOLUTION, DYE_RESOLUTION, CAPTURE_RESOLUTION, DENSITY_DISSIPATION, VELOCITY_DISSIPATION, PRESSURE, PRESSURE_ITERATIONS, CURL, SPLAT_RADIUS, SPLAT_FORCE, SHADING, COLOR_UPDATE_SPEED, BACK_COLOR, TRANSPARENT]);

    return (
        <canvas
            ref={canvasRef}
            id="fluid"
            style={{
                width: '100vw',
                height: '100vh',
                display: 'block',
                position: 'fixed',
                top: 0,
                left: 0,
                zIndex: 50,
                pointerEvents: 'none'
            }}
        />
    );
}