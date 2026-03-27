import React, { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { PerspectiveCamera, useScroll, MeshDistortMaterial, Float, Environment } from "@react-three/drei";
import * as THREE from "three";

interface ExperienceProps {
    introFinished: boolean;
    onIntroComplete: () => void;
}

export const Experience: React.FC<ExperienceProps> = ({ introFinished, onIntroComplete }) => {
    const scroll = useScroll();
    const obj1Ref = useRef<THREE.Mesh>(null);
    const obj2Ref = useRef<THREE.Mesh>(null);
    const obj3Ref = useRef<THREE.Mesh>(null);
    const groupRef = useRef<THREE.Group>(null);

    useEffect(() => {
        if (!introFinished) {
            const timer = setTimeout(() => { onIntroComplete(); }, 2500);
            return () => clearTimeout(timer);
        }
    }, [introFinished, onIntroComplete]);

    useFrame((state, delta) => {
        // --- FIX LỖI MÀN HÌNH ĐEN (CRASH) ---
        // Nếu chưa load xong thanh cuộn thì dừng, không chạy tiếp để tránh lỗi null
        if (!scroll || !scroll.el) return;
        // ------------------------------------

        const offset = scroll.offset;

        // CAMERA
        const targetZ = introFinished ? 14 : 20;
        state.camera.position.z = THREE.MathUtils.lerp(state.camera.position.z, targetZ, delta * 2);
        state.camera.position.x = THREE.MathUtils.lerp(state.camera.position.x, state.pointer.x * 0.5, delta);
        state.camera.position.y = THREE.MathUtils.lerp(state.camera.position.y, state.pointer.y * 0.5, delta);
        state.camera.lookAt(0, 0, 0);

        // XOAY
        if (groupRef.current) {
            groupRef.current.rotation.y += delta * 0.1;
            groupRef.current.rotation.x += delta * 0.05;
        }

        // FADE LOGIC
        if (obj1Ref.current) {
            const opacity = 1 - THREE.MathUtils.smoothstep(offset, 0.2, 0.4);
            const material = obj1Ref.current.material as THREE.Material;
            material.opacity = opacity;
            material.transparent = true;
            obj1Ref.current.visible = opacity > 0;
        }
        if (obj2Ref.current) {
            let opacity = 0;
            if (offset < 0.5) opacity = THREE.MathUtils.smoothstep(offset, 0.25, 0.4);
            else opacity = 1 - THREE.MathUtils.smoothstep(offset, 0.6, 0.75);
            const material = obj2Ref.current.material as THREE.Material;
            material.opacity = opacity;
            material.transparent = true;
            obj2Ref.current.visible = opacity > 0;
            obj2Ref.current.rotation.x += delta * 0.2;
        }
        if (obj3Ref.current) {
            const opacity = THREE.MathUtils.smoothstep(offset, 0.65, 0.85);
            const material = obj3Ref.current.material as THREE.Material;
            material.opacity = opacity;
            material.transparent = true;
            obj3Ref.current.visible = opacity > 0;
        }
    });

    return (
        <>
            <PerspectiveCamera makeDefault position={[0, 0, 20]} fov={45} />
            <Environment preset="forest" />

            <pointLight position={[10, 10, 10]} intensity={2.5} color="#fffcf0" distance={50} />
            <pointLight position={[-10, -10, -10]} intensity={3} color="#4FB3B3" distance={50} />

            <ambientLight intensity={0.6} color="#ffffff" />

            <Float speed={2} rotationIntensity={0.5} floatIntensity={0.5}>
                <group ref={groupRef}>
                    <mesh ref={obj1Ref} scale={2.5}>
                        <sphereGeometry args={[1, 48, 48]} />
                        <MeshDistortMaterial
                            color="#EFEBE2"
                            distort={0.4}
                            speed={2}
                            roughness={0.1}
                            metalness={0.6}
                            clearcoat={1}
                            clearcoatRoughness={0.1}
                            opacity={1}
                            transparent
                        />
                    </mesh>

                    <mesh ref={obj2Ref} visible={false}>
                        <icosahedronGeometry args={[1.6, 0]} />
                        <meshPhysicalMaterial
                            color="#4FB3B3"
                            roughness={0}
                            metalness={0.8}
                            transmission={0.5}
                            thickness={1}
                            wireframe={true}
                            opacity={0}
                            transparent
                        />
                    </mesh>

                    <mesh ref={obj3Ref} visible={false}>
                        <torusGeometry args={[1.2, 0.35, 16, 100]} />
                        <meshPhysicalMaterial
                            color="#EFEBE2"
                            roughness={0.1}
                            metalness={1}
                            clearcoat={1}
                            opacity={0}
                            transparent
                        />
                    </mesh>
                </group>
            </Float>
        </>
    );
};