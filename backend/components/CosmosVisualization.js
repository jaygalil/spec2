import React, { useRef, useMemo, useState, useEffect } from 'react';
import { Canvas, useFrame, useThree, extend } from '@react-three/fiber';
import { Stars, Text, OrbitControls, useTexture, Sphere } from '@react-three/drei';
import { motion } from 'framer-motion';
import * as THREE from 'three';
// Import star data - will be loaded dynamically to avoid SSR issues
let starData = {
  stars: [],
  nebulae: [],
  galaxies: [],
  constellations: []
};

// Extend Three.js with custom materials
extend({ OrbitControls });

// Star component
function Star({ position, color, size, name, onClick, hovered, onHover }) {
  const meshRef = useRef();
  const [hover, setHover] = useState(false);
  
  useFrame((state) => {
    if (meshRef.current) {
      // Gentle pulsing animation for stars
      meshRef.current.scale.x = meshRef.current.scale.y = meshRef.current.scale.z = 
        size + Math.sin(state.clock.elapsedTime * 2) * 0.1 * size;
      
      // Gentle rotation
      meshRef.current.rotation.y = state.clock.elapsedTime * 0.5;
    }
  });

  return (
    <group position={position}>
      <mesh
        ref={meshRef}
        onClick={onClick}
        onPointerOver={() => {
          setHover(true);
          onHover(name);
        }}
        onPointerOut={() => {
          setHover(false);
          onHover(null);
        }}
      >
        <sphereGeometry args={[size, 16, 16]} />
        <meshStandardMaterial 
          color={color} 
          emissive={color} 
          emissiveIntensity={hover || hovered ? 0.8 : 0.3}
          transparent
          opacity={0.9}
        />
      </mesh>
      
      {/* Glowing halo effect */}
      <mesh scale={[1.5, 1.5, 1.5]}>
        <sphereGeometry args={[size, 8, 8]} />
        <meshStandardMaterial 
          color={color}
          transparent
          opacity={hover || hovered ? 0.3 : 0.1}
          side={THREE.BackSide}
        />
      </mesh>
      
      {/* Star label */}
      {(hover || hovered) && (
        <Text
          position={[0, size + 0.5, 0]}
          fontSize={0.3}
          color="white"
          anchorX="center"
          anchorY="middle"
        >
          {name}
        </Text>
      )}
    </group>
  );
}

// Nebula component
function Nebula({ position, color, size, name, type }) {
  const meshRef = useRef();
  const [hover, setHover] = useState(false);
  
  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.x = state.clock.elapsedTime * 0.1;
      meshRef.current.rotation.y = state.clock.elapsedTime * 0.2;
    }
  });

  return (
    <group position={position}>
      <mesh
        ref={meshRef}
        onPointerOver={() => setHover(true)}
        onPointerOut={() => setHover(false)}
      >
        <sphereGeometry args={[size / 10, 32, 32]} />
        <meshStandardMaterial 
          color={color}
          transparent
          opacity={0.4}
          side={THREE.DoubleSide}
        />
      </mesh>
      
      {hover && (
        <Text
          position={[0, size/10 + 0.8, 0]}
          fontSize={0.2}
          color={color}
          anchorX="center"
          anchorY="middle"
        >
          {name} ({type})
        </Text>
      )}
    </group>
  );
}

// Galaxy component
function Galaxy({ position, size, name }) {
  const meshRef = useRef();
  const [hover, setHover] = useState(false);
  
  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.z = state.clock.elapsedTime * 0.1;
    }
  });

  // Create spiral galaxy geometry
  const spiralPoints = useMemo(() => {
    const points = [];
    for (let i = 0; i < 1000; i++) {
      const angle = i * 0.1;
      const radius = (angle / 10) * (size / 100);
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      const z = (Math.random() - 0.5) * 0.2;
      points.push(new THREE.Vector3(x, y, z));
    }
    return points;
  }, [size]);

  const galaxyGeometry = useMemo(() => {
    const geometry = new THREE.BufferGeometry().setFromPoints(spiralPoints);
    return geometry;
  }, [spiralPoints]);

  return (
    <group position={position}>
      <points
        ref={meshRef}
        geometry={galaxyGeometry}
        onPointerOver={() => setHover(true)}
        onPointerOut={() => setHover(false)}
      >
        <pointsMaterial
          size={0.02}
          color="#87CEEB"
          transparent
          opacity={0.8}
          sizeAttenuation={true}
        />
      </points>
      
      {hover && (
        <Text
          position={[0, size/100 + 1, 0]}
          fontSize={0.3}
          color="white"
          anchorX="center"
          anchorY="middle"
        >
          {name}
        </Text>
      )}
    </group>
  );
}

// Convert celestial coordinates to 3D position
function celestialToCartesian(ra, dec, distance = 20) {
  const raRad = (ra * Math.PI) / 180;
  const decRad = (dec * Math.PI) / 180;
  
  const x = distance * Math.cos(decRad) * Math.cos(raRad);
  const y = distance * Math.sin(decRad);
  const z = distance * Math.cos(decRad) * Math.sin(raRad);
  
  return [x, y, z];
}

// Main cosmos scene
function CosmosScene({ selectedStar, onStarClick }) {
  const { camera } = useThree();
  const [hoveredStar, setHoveredStar] = useState(null);
  
  // Position camera
  useEffect(() => {
    camera.position.set(0, 0, 25);
  }, [camera]);

  // Convert star data to 3D positions
  const stars = useMemo(() => {
    return starData.stars.map((star) => ({
      ...star,
      position: celestialToCartesian(star.ra, star.dec, 15 + Math.random() * 10),
      size: Math.max(0.1, (2 - star.magnitude) * 0.1), // Brighter stars are larger
    }));
  }, []);

  // Convert nebulae to 3D positions
  const nebulae = useMemo(() => {
    return starData.nebulae.map((nebula) => ({
      ...nebula,
      position: celestialToCartesian(nebula.ra, nebula.dec, 20 + Math.random() * 15),
    }));
  }, []);

  // Convert galaxies to 3D positions
  const galaxies = useMemo(() => {
    return starData.galaxies.map((galaxy) => ({
      ...galaxy,
      position: celestialToCartesian(galaxy.ra, galaxy.dec, 30 + Math.random() * 20),
    }));
  }, []);

  return (
    <>
      {/* Ambient lighting */}
      <ambientLight intensity={0.2} />
      <pointLight position={[10, 10, 10]} intensity={0.5} />
      
      {/* Background stars */}
      <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade />
      
      {/* Render catalog stars */}
      {stars.map((star) => (
        <Star
          key={star.id}
          position={star.position}
          color={star.color}
          size={star.size}
          name={star.name}
          hovered={selectedStar?.id === star.id}
          onClick={() => onStarClick(star)}
          onHover={setHoveredStar}
        />
      ))}
      
      {/* Render nebulae */}
      {nebulae.map((nebula) => (
        <Nebula
          key={nebula.id}
          position={nebula.position}
          color={nebula.color}
          size={nebula.size}
          name={nebula.name}
          type={nebula.type}
        />
      ))}
      
      {/* Render galaxies */}
      {galaxies.map((galaxy) => (
        <Galaxy
          key={galaxy.id}
          position={galaxy.position}
          size={galaxy.size}
          name={galaxy.name}
        />
      ))}
      
      {/* Orbit controls for interaction */}
      <OrbitControls
        enablePan={true}
        enableZoom={true}
        enableRotate={true}
        minDistance={5}
        maxDistance={100}
        autoRotate={true}
        autoRotateSpeed={0.5}
      />
    </>
  );
}

// Star information panel
function StarInfoPanel({ star, onClose }) {
  if (!star) return null;

  return (
    <motion.div
      initial={{ opacity: 0, x: 300 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 300 }}
      className="absolute top-4 right-4 bg-black bg-opacity-80 text-white p-6 rounded-lg max-w-sm backdrop-blur-sm border border-blue-400"
    >
      <button
        onClick={onClose}
        className="absolute top-2 right-2 text-gray-400 hover:text-white"
      >
        ✕
      </button>
      
      <h3 className="text-xl font-bold mb-3 text-blue-300">{star.name}</h3>
      
      <div className="space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-gray-300">Magnitude:</span>
          <span>{star.magnitude}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-300">Distance:</span>
          <span>{star.distance} ly</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-300">Spectral Class:</span>
          <span>{star.spectralClass}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-300">RA:</span>
          <span>{star.ra.toFixed(2)}°</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-300">Dec:</span>
          <span>{star.dec.toFixed(2)}°</span>
        </div>
      </div>
      
      <div className="mt-4 p-3 bg-blue-900 bg-opacity-50 rounded">
        <p className="text-xs text-blue-200">
          Click and drag to explore the cosmos. Use mouse wheel to zoom in/out.
        </p>
      </div>
    </motion.div>
  );
}

// Main cosmos visualization component
export default function CosmosVisualization({ onInteraction }) {
  const [selectedStar, setSelectedStar] = useState(null);
  const [dataLoaded, setDataLoaded] = useState(false);

  // Load star data dynamically
  useEffect(() => {
    const loadStarData = async () => {
      try {
        const response = await fetch('/data.json');
        const data = await response.json();
        starData.stars = data.stars || [];
        starData.nebulae = data.nebulae || [];
        starData.galaxies = data.galaxies || [];
        starData.constellations = data.constellations || [];
        setDataLoaded(true);
      } catch (error) {
        console.error('Failed to load star data:', error);
        // Use fallback data
        starData.stars = [
          {
            id: 1,
            name: "Sirius",
            ra: 101.287,
            dec: -16.716,
            magnitude: -1.46,
            spectralClass: "A1V",
            distance: 8.6,
            color: "#9bb0ff"
          },
          {
            id: 2,
            name: "Vega",
            ra: 279.234,
            dec: 38.784,
            magnitude: 0.03,
            spectralClass: "A0V",
            distance: 25.04,
            color: "#9bb0ff"
          }
        ];
        setDataLoaded(true);
      }
    };

    loadStarData();
  }, []);
  
  const handleStarClick = (star) => {
    setSelectedStar(star);
    onInteraction?.(star);
  };

  const handleCloseInfo = () => {
    setSelectedStar(null);
  };

  if (!dataLoaded) {
    return (
      <div className="relative w-full h-full bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex items-center justify-center">
        <div className="text-center text-white">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-white mx-auto mb-4"></div>
          <p className="text-xl">Loading the cosmos...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full">
      <Canvas camera={{ position: [0, 0, 25], fov: 75 }}>
        <CosmosScene selectedStar={selectedStar} onStarClick={handleStarClick} />
      </Canvas>
      
      <StarInfoPanel star={selectedStar} onClose={handleCloseInfo} />
      
      {/* Instructions overlay */}
      <div className="absolute bottom-4 left-4 bg-black bg-opacity-60 text-white p-4 rounded-lg backdrop-blur-sm">
        <h4 className="font-bold mb-2">🌌 Interactive Cosmos</h4>
        <ul className="text-sm space-y-1">
          <li>• Click on stars to learn more</li>
          <li>• Drag to rotate view</li>
          <li>• Scroll to zoom</li>
          <li>• Explore nebulae and galaxies</li>
        </ul>
      </div>
    </div>
  );
}