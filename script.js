// Variables globales para almacenar datos y gráficos
let globalData = {};
let charts = {};

// Configuración para la generación de coeficientes aleatorios
const COEFFICIENTS_CONFIG = {
    ROWS: 3,    // 3 filas: Amplitudes, Frecuencias, Fases
    COLS: 7     // 7 columnas (para Y1 a Y7)
};

// Parámetros de configuración
const CONFIG = {
    X_MIN: 0,
    X_MAX: 360,
    DATA_POINTS: 361 // De 0 a 360 - Todos los datos se muestran con scroll
};

/* ===============================================
   FUNCIONES DE GENERACIÓN DE COEFICIENTES ALEATORIOS
   =============================================== */

/**
 * Genera un número aleatorio usando la fórmula (RAND()-RAND()) del Excel
 */
function randomTriangular() {
    return Math.random() - Math.random();
}

/**
 * Genera matriz de coeficientes aleatorios usando la fórmula del Excel
 */
function generateRandomCoefficients(factor) {
    const coefficients = [];
    
    // Generar 3 filas de coeficientes (Amplitud, Frecuencia, Fase)
    const rowNames = ['Amplitudes (A)', 'Frecuencias (B)', 'Fases (φ)'];
    for (let row = 0; row < COEFFICIENTS_CONFIG.ROWS; row++) {
        const coeffRow = [];
        
        // Generar 7 coeficientes por fila (para Y1 a Y7)
        for (let col = 0; col < COEFFICIENTS_CONFIG.COLS; col++) {
            // Aplicar la fórmula: (RAND()-RAND()) * factor
            const coefficient = randomTriangular() * factor;
            coeffRow.push(coefficient);
        }
        
        coefficients.push(coeffRow);
    }
    
    return coefficients;
}

/* ===============================================
   FUNCIONES DE CÁLCULO MATEMÁTICO
   =============================================== */

/**
 * Calcula Y1 a Y7 para un valor X dado usando la fórmula sinusoidal del Excel
 */
function calculateYValues(x, coefficients) {
    const yValues = [];
    
    // Calcular cada Yi usando la fórmula sinusoidal exacta del Excel
    for (let i = 0; i < 7; i++) {
        const A = coefficients[0][i];    // Amplitud
        const B = coefficients[1][i];    // Factor de frecuencia
        const phi = coefficients[2][i];  // Fase φ en grados
        
        // IMPLEMENTACIÓN EXACTA DE LA FÓRMULA EXCEL:
        const angleInDegrees = B * x + phi;
        const angleInRadians = angleInDegrees * Math.PI / 180;
        const yi = A * Math.sin(angleInRadians);
        
        yValues.push(yi);
    }
    
    return yValues;
}

/**
 * Calcula la suma de todos los valores Y
 */
function calculateYSum(yValues) {
    return yValues.reduce((sum, y) => sum + y, 0);
}

/**
 * Normaliza un valor entre 0 y 1
 */
function normalize(value, min, max) {
    if (max === min) return 0.5;
    return (value - min) / (max - min);
}

/* ===============================================
   GENERACIÓN DE DATOS PRINCIPALES
   =============================================== */

/**
 * Genera todos los datos principales basados en el factor de multiplicación
 */
function generateData(factor) {
    // Generar coeficientes aleatorios cada vez
    const coefficients = generateRandomCoefficients(factor);
    const data = [];
        
    // Generar datos para cada valor de X (0 a 360)
    for (let x = 0; x <= CONFIG.X_MAX; x++) {
        const yValues = calculateYValues(x, coefficients);
        const ySum = calculateYSum(yValues);
        
        data.push({
            x: x,
            y1: yValues[0],
            y2: yValues[1],
            y3: yValues[2],
            y4: yValues[3],
            y5: yValues[4],
            y6: yValues[5],
            y7: yValues[6],
            ySum: ySum,
            xNormalized: 0,
            ySumNormalized: 0
        });
    }
    
    // Calcular rangos dinámicos de Y
    const ySums = data.map(point => point.ySum);
    const yMin = Math.min(...ySums);
    const yMax = Math.max(...ySums);
        
    // Calcular valores normalizados
    data.forEach(point => {
        point.xNormalized = normalize(point.x, CONFIG.X_MIN, CONFIG.X_MAX);
        point.ySumNormalized = normalize(point.ySum, yMin, yMax);
    });
        
    return {
        coefficients: coefficients,
        data: data,
        yMin: yMin,
        yMax: yMax
    };
}

/* ===============================================
   ALGORITMOS DE BINNING
   =============================================== */

/**
 * Realiza binning de los datos normalizados
 */
function performBinning(data, binSize) {
    const bins = [];
    const numBins = Math.ceil(1 / binSize);
        
    // Crear bins vacíos
    for (let i = 0; i < numBins; i++) {
        const xa = i * binSize;
        const xb = Math.min((i + 1) * binSize, 1);
        const xCenter = (xa + xb) / 2;
        
        bins.push({
            xa: xa,
            xb: xb,
            xCenter: xCenter,
            values: [],
            yAverage: 0
        });
    }
    
    // Asignar datos a bins
    data.forEach(point => {
        const binIndex = Math.min(Math.floor(point.xNormalized / binSize), numBins - 1);
        bins[binIndex].values.push(point.ySumNormalized);
    });
    
    // Calcular promedio para cada bin
    bins.forEach(bin => {
        if (bin.values.length > 0) {
            bin.yAverage = bin.values.reduce((sum, val) => sum + val, 0) / bin.values.length;
        }
    });
    
    return bins;
}

/* ===============================================
   FUNCIONES DE RENDERIZADO DE TABLAS CON SCROLL MEJORADO
   =============================================== */

/**
 * Renderiza la tabla de coeficientes aleatorios
 */
function renderCoefficientsTable(coefficients) {
    const tbody = document.getElementById('coefficientsBody');
    tbody.innerHTML = '';
    
    const rowLabels = [
        'Amplitudes (A)',
        'Frecuencias (B)', 
        'Fases (φ) en grados'
    ];
    
    coefficients.forEach((row, index) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${rowLabels[index]}</strong></td>
            ${row.map(coeff => `<td>${coeff.toFixed(6)}</td>`).join('')}
        `;
        tbody.appendChild(tr);
    });
}

/**
 * Renderiza la tabla de datos principales CON SCROLL INTEGRADO
 */
function renderDataTable(data) {
    const tbody = document.getElementById('dataBody');
    tbody.innerHTML = '';
        
    // Renderizar TODOS los datos - el contenedor con scroll manejará la visualización
    data.forEach((point, index) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${point.x}</td>
            <td>${point.y1.toFixed(4)}</td>
            <td>${point.y2.toFixed(4)}</td>
            <td>${point.y3.toFixed(4)}</td>
            <td>${point.y4.toFixed(4)}</td>
            <td>${point.y5.toFixed(4)}</td>
            <td>${point.y6.toFixed(4)}</td>
            <td>${point.y7.toFixed(4)}</td>
            <td>${point.ySum.toFixed(4)}</td>
        `;
        
        // Agregar animación de entrada escalonada
        tr.style.animationDelay = `${Math.min(index * 0.01, 1)}s`;
        tbody.appendChild(tr);
    });
}

/**
 * Renderiza la tabla de datos normalizados CON SCROLL INTEGRADO
 */
function renderNormalizedTable(data) {
    const tbody = document.getElementById('normalizedBody');
    tbody.innerHTML = '';
    
    // Renderizar TODOS los datos - el contenedor con scroll manejará la visualización
    data.forEach((point, index) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${point.xNormalized.toFixed(6)}</td>
            <td>${point.ySumNormalized.toFixed(6)}</td>
        `;
        
        // Agregar animación de entrada escalonada
        tr.style.animationDelay = `${Math.min(index * 0.01, 1)}s`;
        tbody.appendChild(tr);
    });
}

/**
 * Renderiza tabla de rangos (binning)
 */
function renderRangeTable(bins, tableBodyId) {
    const tbody = document.getElementById(tableBodyId);
    tbody.innerHTML = '';
    
    bins.forEach(bin => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${bin.xa.toFixed(3)}</td>
            <td>${bin.xb.toFixed(3)}</td>
            <td>${bin.xCenter.toFixed(3)}</td>
            <td>${bin.yAverage.toFixed(6)}</td>
        `;
        tbody.appendChild(tr);
    });
}

/* ===============================================
   FUNCIONES DE CREACIÓN DE GRÁFICOS
   =============================================== */

/**
 * Destruye un gráfico existente si existe
 */
function destroyChart(chartKey) {
    if (charts[chartKey]) {
        charts[chartKey].destroy();
        delete charts[chartKey];
    }
}

/**
 * Crea gráfico de datos normalizados
 */
function createNormalizedChart(data) {
    destroyChart('normalized');
    
    const ctx = document.getElementById('normalizedChart').getContext('2d');
    
    // Tomar una muestra de datos para evitar sobrecarga visual
    const sampleData = data.filter((_, index) => index % 5 === 0);
    
    charts.normalized = new Chart(ctx, {
        type: 'line',
        data: {
            labels: sampleData.map(point => point.xNormalized.toFixed(3)),
            datasets: [{
                label: 'Y Normalizado',
                data: sampleData.map(point => point.ySumNormalized),
                borderColor: '#3498db',
                backgroundColor: 'rgba(52, 152, 219, 0.1)',
                borderWidth: 2,
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: 'Distribución de Y Normalizado vs X Normalizado',
                    font: { size: 16, weight: 'bold' }
                },
                legend: {
                    display: true,
                    position: 'top'
                }
            },
            scales: {
                x: {
                    title: {
                        display: true,
                        text: 'X Normalizado'
                    }
                },
                y: {
                    title: {
                        display: true,
                        text: 'Y Normalizado'
                    }
                }
            }
        }
    });
}

/**
 * Crea gráfico de rangos (binning)
 */
function createRangeChart(bins, chartId, chartKey, title, color) {
    destroyChart(chartKey);
    
    const ctx = document.getElementById(chartId).getContext('2d');
    
    charts[chartKey] = new Chart(ctx, {
        type: 'line',
        data: {
            labels: bins.map(bin => bin.xCenter.toFixed(3)),
            datasets: [{
                label: 'Y Promedio por Rango',
                data: bins.map(bin => bin.yAverage),
                borderColor: color,
                backgroundColor: color.replace('rgb', 'rgba').replace(')', ', 0.1)'),
                borderWidth: 3,
                fill: true,
                tension: 0.3,
                pointRadius: 5,
                pointHoverRadius: 7
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: title,
                    font: { size: 16, weight: 'bold' }
                },
                legend: {
                    display: true,
                    position: 'top'
                }
            },
            scales: {
                x: {
                    title: {
                        display: true,
                        text: 'X Centro del Rango'
                    }
                },
                y: {
                    title: {
                        display: true,
                        text: 'Y Promedio'
                    }
                }
            }
        }
    });
}

/**
 * Crea gráfico combinado con múltiples datasets
 */
function createCombinedChart(data, bins01, bins005) {
    destroyChart('combined');
    
    const ctx = document.getElementById('combinedChart').getContext('2d');
    
    // Tomar muestra de datos originales
    const sampleData = data.filter((_, index) => index % 10 === 0);
    
    charts.combined = new Chart(ctx, {
        type: 'line',
        data: {
            datasets: [
                {
                    label: 'Datos Originales (Y Normalizado)',
                    data: sampleData.map(point => ({
                        x: point.xNormalized,
                        y: point.ySumNormalized
                    })),
                    borderColor: '#95a5a6',
                    backgroundColor: 'rgba(149, 165, 166, 0.1)',
                    borderWidth: 1,
                    pointRadius: 1,
                    showLine: true,
                    tension: 0.1
                },
                {
                    label: 'Binning 0.1',
                    data: bins01.map(bin => ({
                        x: bin.xCenter,
                        y: bin.yAverage
                    })),
                    borderColor: '#e74c3c',
                    backgroundColor: 'rgba(231, 76, 60, 0.1)',
                    borderWidth: 3,
                    pointRadius: 6,
                    showLine: true,
                    tension: 0.3
                },
                {
                    label: 'Binning 0.05',
                    data: bins005.map(bin => ({
                        x: bin.xCenter,
                        y: bin.yAverage
                    })),
                    borderColor: '#27ae60',
                    backgroundColor: 'rgba(39, 174, 96, 0.1)',
                    borderWidth: 2,
                    pointRadius: 4,
                    showLine: true,
                    tension: 0.3
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: 'Comparación: Datos Originales vs Binning 0.1 vs Binning 0.05',
                    font: { size: 16, weight: 'bold' }
                },
                legend: {
                    display: true,
                    position: 'top'
                }
            },
            scales: {
                x: {
                    type: 'linear',
                    position: 'bottom',
                    title: {
                        display: true,
                        text: 'X Normalizado'
                    }
                },
                y: {
                    title: {
                        display: true,
                        text: 'Y Normalizado / Y Promedio'
                    }
                }
            }
        }
    });
}

/* ===============================================
   FUNCIÓN PRINCIPAL DE ACTUALIZACIÓN
   =============================================== */

/**
 * Actualiza todos los datos y visualizaciones
 */
function updateAllData() {
    // Obtener factor de multiplicación del input
    const factor = parseFloat(document.getElementById('multiplicationFactor').value) || 10;
    
    // Generar datos principales con coeficientes aleatorios nuevos
    const result = generateData(factor);
    globalData = result;
    
    // Realizar binning
    const bins01 = performBinning(result.data, 0.1);
    const bins005 = performBinning(result.data, 0.05);
    
    // Renderizar tablas
    renderCoefficientsTable(result.coefficients);
    renderDataTable(result.data);
    renderNormalizedTable(result.data);
    renderRangeTable(bins01, 'range01Body');
    renderRangeTable(bins005, 'range005Body');
    
    // Crear gráficos
    createNormalizedChart(result.data);
    createRangeChart(bins01, 'range01Chart', 'range01', 
        'Binning con Rango 0.1', '#e74c3c');
    createRangeChart(bins005, 'range005Chart', 'range005', 
        'Binning con Rango 0.05', '#27ae60');
    createCombinedChart(result.data, bins01, bins005);
}

/* ===============================================
   INICIALIZACIÓN Y EVENT LISTENERS
   =============================================== */

/**
 * Inicializa la aplicación cuando el DOM está listo
 */
document.addEventListener('DOMContentLoaded', function() {
    
    // Configurar event listeners
    const updateButton = document.getElementById('updateData');
    const regenerateButton = document.getElementById('regenerateCoeffs');
    const factorInput = document.getElementById('multiplicationFactor');
    
    if (!updateButton || !regenerateButton || !factorInput) {
        console.error('❌ Error: No se pudieron encontrar todos los elementos del DOM');
        return;
    }
    
    // Event listeners
    updateButton.addEventListener('click', function() {
        updateAllData();
    });
    
    regenerateButton.addEventListener('click', function() {
        updateAllData();
    });
    
    factorInput.addEventListener('input', function() {
        clearTimeout(window.updateTimeout);
        window.updateTimeout = setTimeout(updateAllData, 500);
    });
    
    factorInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            updateAllData();
        }
    });
    
    updateAllData();
});

/**
 * Manejo de errores globales
 */
window.addEventListener('error', function(e) {
    console.error('❌ Error en la aplicación:', e.error);
    alert('Ha ocurrido un error. Por favor, recarga la página.');
});