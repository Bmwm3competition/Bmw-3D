// --- ESTADO GLOBAL DA APLICAÇÃO ---
let state = {
    model: '320i',
    color: '0xffffff',
    engineOn: false,
    mode: 'Comfort',
    distance: 0,
    cameraView: 'exterior', // exterior | interna
    stage: 'selection' // selection | customization | drive | accessories | finalDrive | payment | success
};

// --- VARIÁVEIS DO AMBIENTE 3D (THREE.JS) ---
let scene, camera, renderer, carMesh, groundGrid;

function init3D() {
    const container = document.getElementById('canvas-container');
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1a1a1a);

    // Configuração de Câmera Proporcional
    camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 3, 6);

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    container.appendChild(renderer.domElement);

    // Iluminação do Cenário
    const light = new THREE.DirectionalLight(0xffffff, 1);
    light.position.set(5, 10, 7).normalize();
    scene.add(light);
    scene.add(new THREE.AmbientLight(0x404040));

    // Modelo Geométrico Simulado do Carro (Representação Rápida)
    const geometry = new THREE.BoxGeometry(2, 1, 4);
    const material = new THREE.MeshLambertMaterial({ color: 0xffffff });
    carMesh = new THREE.Mesh(geometry, material);
    carMesh.position.y = 0.5;
    scene.add(carMesh);

    // Chão Quadriculado (Gera percepção de velocidade)
    groundGrid = new THREE.GridHelper(200, 50, 0x0066cc, 0x444444);
    scene.add(groundGrid);

    window.addEventListener('resize', onWindowResize);
    animate();
}

// Loop de Renderização Contínua
function animate() {
    requestAnimationFrame(animate);
    
    // Simulação do movimento da pista conforme o Test Drive avança
    if (state.engineOn && (state.stage === 'drive' || state.stage === 'finalDrive')) {
        let speedMultiplier = state.mode === 'Sport' ? 0.4 : 0.2;
        groundGrid.position.z += speedMultiplier;
        if (groundGrid.position.z > 4) groundGrid.position.z = 0;
    }

    // Efeito de visualização orbital 360° automática quando parado na garagem
    if (state.cameraView === 'exterior' && !state.engineOn) {
        carMesh.rotation.y += 0.005;
    } else if (state.cameraView === 'exterior') {
        carMesh.rotation.y = 0;
    }

    renderer.render(scene, camera);
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

// --- CONTROLE DE ETAPAS INTERATIVAS ---

function nextStep(step) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    
    if (step === 'customization') {
        state.model = document.getElementById('car-model').value;
        document.getElementById('screen-customization').classList.add('active');
        state.stage = 'customization';
    }
}

function updateCarVisual() {
    state.color = document.getElementById('car-color').value;
    carMesh.material.color.setHex(state.color);
}

function startTestDrive() {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById('screen-drive').classList.add('active');
    document.getElementById('hud-model').innerText = "BMW " + state.model;
    state.stage = 'drive';
    updateCarVisual();
}

function toggleEngine() {
    state.engineOn = !state.engineOn;
    const statusText = document.getElementById('engine-status');
    const btnDrive = document.getElementById('btn-drive');
    
    if (state.engineOn) {
        statusText.innerText = "Ligado Vroom!";
        statusText.style.color = "green";
        btnDrive.disabled = false;
        btnDrive.style.background = "#0066cc";
    } else {
        statusText.innerText = "Desligado";
        statusText.style.color = "red";
        btnDrive.disabled = true;
        btnDrive.style.background = "#444";
    }
}

function changeCamera() {
    if (state.cameraView === 'exterior') {
        state.cameraView = 'interna';
        camera.position.set(0, 0.6, 0.2); // Transiciona a visão para dentro do chassi
        carMesh.rotation.y = 0;
    } else {
        state.cameraView = 'exterior';
        camera.position.set(0, 3, 6); // Retorna para visão aérea externa
    }
}

function changeMode() {
    state.mode = state.mode === 'Comfort' ? 'Sport' : 'Comfort';
    document.getElementById('drive-mode').innerText = state.mode;
}

function drive() {
    if (!state.engineOn) return;
    
    // Cálculo do acúmulo de distância por clique baseado no modo ativado
    let speed = state.mode === 'Sport' ? 0.1 : 0.05;
    state.distance = parseFloat((state.distance + speed).toFixed(2));
    document.getElementById('distance').innerText = state.distance;

    // Condição 1: Pitstop Obrigatório nos 1.5 km
    if (state.stage === 'drive' && state.distance >= 1.5) {
        state.distance = 1.5;
        document.getElementById('distance').innerText = "1.5";
        state.stage = 'accessories';
        toggleEngine(); 
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        document.getElementById('screen-accessories').classList.add('active');
    }
    
    // Condição 2: Fim da jornada com +2 km adicionais (Total de 3.5 km)
    if (state.stage === 'finalDrive' && state.distance >= 3.5) {
        state.distance = 3.5;
        document.getElementById('distance').innerText = "3.5";
        state.stage = 'payment';
        toggleEngine();
        goToPayment();
    }
}

function resumeDrive() {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById('screen-drive').classList.add('active');
    state.stage = 'finalDrive';
    toggleEngine(); // Aciona motor automaticamente para a segunda parte da pista
}

function goToPayment() {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById('screen-payment').classList.add('active');
    
    let accs = [];
    if(document.getElementById('acc1').checked) accs.push("Aerofólio Esportivo M");
    if(document.getElementById('acc2').checked) accs.push("Teto Solar Panorâmico");
    
    document.getElementById('summary-text').innerHTML = `
        <strong>Modelo Escolhido:</strong> BMW ${state.model}<br>
        <strong>Acessórios Instalados no km 1.5:</strong> ${accs.length > 0 ? accs.join(', ') : 'Nenhum'}<br>
        <strong>Simulação Rodoviária:</strong> 3.5 km percorridos com sucesso!
    `;
}

function finishOrder() {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById('screen-success').classList.add('active');
}

// Inicializa a aplicação ao carregar a página
window.onload = init3D;