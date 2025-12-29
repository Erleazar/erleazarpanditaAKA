document.addEventListener('DOMContentLoaded', () => {
    class CategoryNode {
        constructor(id) {
            this.id = id;
            this.subCategories = [];
        }
    }

    let historyData = [{ n: 0, iter: 0, rec: 0 }];
    let myChart = null;
    const ITERATIONS = 100;

    const depthInput = document.getElementById('depthInput');
    const branchInput = document.getElementById('branchInput');
    const runBtn = document.getElementById('runBtn');
    const resetBtn = document.getElementById('resetBtn');
    const globalStatus = document.getElementById('globalStatus');
    const treeCanvas = document.getElementById('treeCanvas');
    const treeMessage = document.getElementById('treeMessage');

    const cards = {
        tree: { el: document.getElementById('card-tree'), status: document.querySelector('#card-tree .status-text'), result: document.querySelector('#card-tree .value') },
        iterative: { el: document.getElementById('card-iterative'), status: document.querySelector('#card-iterative .status-text'), result: document.querySelector('#card-iterative .value') },
        recursive: { el: document.getElementById('card-recursive'), status: document.querySelector('#card-recursive .status-text'), result: document.querySelector('#card-recursive .value') }
    };

    const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));

    let categoryCount = 0;
    function buildCatalogTree(currentDepth, maxDepth, branches) {
        categoryCount++;
        const node = new CategoryNode(categoryCount);
        if (currentDepth < maxDepth) {
            for (let i = 0; i < branches; i++) {
                node.subCategories.push(buildCatalogTree(currentDepth + 1, maxDepth, branches));
            }
        }
        return node;
    }

    function dfsIterative(root) {
        if (!root) return;
        let stack = [root];
        let checkedCount = 0;
        while (stack.length) {
            let node = stack.pop();
            checkedCount++;
            for (let i = node.subCategories.length - 1; i >= 0; i--) {
                stack.push(node.subCategories[i]);
            }
        }
        return checkedCount;
    }

    function dfsRecursive(node) {
        if (!node) return 0;
        let count = 1;
        for (let sub of node.subCategories) {
            count += dfsRecursive(sub);
        }
        return count;
    }

    function drawCatalogVisual(rootNode, depth, branchFactor) {
        if (!treeCanvas) return;
        const ctx = treeCanvas.getContext('2d');
        const isTooBig = depth > 5 || (depth > 4 && branchFactor > 2) || branchFactor > 4;

        if (isTooBig) {
            ctx.clearRect(0, 0, treeCanvas.width, treeCanvas.height);
            treeMessage.style.display = 'block';
            treeMessage.innerHTML = `
                <strong>Struktur Katalog Terlalu Besar</strong><br>
                Total ${categoryCount.toLocaleString()} Kategori.<br>
                Visualisasi disembunyikan untuk performa, namun perhitungan tetap berjalan.
            `;
            return;
        }

        treeMessage.style.display = 'none';
        
        const levelHeight = 60; 
        const leafWidth = 40;
        const totalLeaves = Math.pow(branchFactor, depth);
        treeCanvas.width = Math.max(800, totalLeaves * leafWidth + 50);
        treeCanvas.height = Math.max(350, (depth * levelHeight) + 100);

        ctx.clearRect(0, 0, treeCanvas.width, treeCanvas.height);
        
        function drawNode(node, x, y, level, availableWidth) {
            if (!node) return;
            
            if (node.subCategories.length > 0) {
                const sectionWidth = availableWidth / node.subCategories.length;
                let startX = x - (availableWidth / 2) + (sectionWidth / 2);
                
                node.subCategories.forEach((child, index) => {
                    const childX = startX + (index * sectionWidth);
                    const childY = y + levelHeight;
                    
                    ctx.beginPath(); 
                    ctx.moveTo(x, y + 15); 
                    ctx.lineTo(childX, childY - 15);
                    ctx.strokeStyle = '#CBD5E1'; 
                    ctx.lineWidth = 2; 
                    ctx.stroke();
                    
                    drawNode(child, childX, childY, level + 1, sectionWidth);
                });
            }

            ctx.beginPath(); 
            ctx.arc(x, y, 15, 0, 2 * Math.PI);
            ctx.fillStyle = '#F97316';
            ctx.fill(); 
            ctx.strokeStyle = '#fff'; 
            ctx.lineWidth = 2; 
            ctx.stroke();
            
            ctx.fillStyle = '#fff'; 
            ctx.font = 'bold 10px Arial';
            ctx.textAlign = 'center'; 
            ctx.textBaseline = 'middle'; 
            ctx.fillText(node.id, x, y);
        }

        drawNode(rootNode, treeCanvas.width / 2, 40, 0, treeCanvas.width * 0.9);
    }

    function initChart() {
        if (typeof Chart === 'undefined') {
            globalStatus.textContent = "Error: Internet diperlukan untuk memuat grafik.";
            return;
        }

        const ctx = document.getElementById('performanceChart').getContext('2d');
        
        myChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: [],
                datasets: [
                    {
                        label: 'Iteratif (Looping)',
                        data: [],
                        borderColor: '#F97316',
                        backgroundColor: '#F97316',
                        pointBackgroundColor: '#F97316',
                        borderWidth: 3,
                        pointRadius: 6,
                        tension: 0
                    },
                    {
                        label: 'Rekursif (Fungsi)',
                        data: [],
                        borderColor: '#3B82F6',
                        backgroundColor: '#3B82F6',
                        pointBackgroundColor: '#3B82F6',
                        borderWidth: 3,
                        pointRadius: 6,
                        tension: 0
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'top' },
                    title: { 
                        display: true, 
                        text: 'Performa Pencarian Produk (Semakin Rendah Semakin Cepat)',
                        font: { size: 14 }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return context.dataset.label + ': ' + context.raw.toFixed(4) + ' ms';
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        title: { display: true, text: 'Waktu Eksekusi (ms)', font: {weight: 'bold'} }
                    },
                    x: {
                        title: { display: true, text: 'Jumlah Kategori & Produk (N)', font: {weight: 'bold'} }
                    }
                }
            }
        });
        
        updateChartWithHistory();
    }

    function updateChartWithHistory() {
        if (!myChart) return;
        
        historyData.sort((a, b) => a.n - b.n);

        const labels = historyData.map(d => `N=${d.n.toLocaleString()}`);
        const dIter = historyData.map(d => d.iter);
        const dRec = historyData.map(d => d.rec);

        myChart.data.labels = labels;
        myChart.data.datasets[0].data = dIter;
        myChart.data.datasets[1].data = dRec;
        myChart.update();
    }

    function setCardState(key, state, result = "-") {
        const card = cards[key];
        card.el.className = `step-card ${state}`;
        if (state === 'processing') { card.status.textContent = 'Memproses...'; card.result.textContent = '...'; }
        else if (state === 'done') { card.status.textContent = 'Selesai'; card.result.textContent = result; }
        else if (state === 'error') { card.status.textContent = 'Gagal'; card.result.textContent = result; }
        else { card.status.textContent = 'Menunggu...'; card.result.textContent = '-'; }
    }

    async function runSimulation() {
        const depth = parseInt(depthInput.value);
        const branch = parseInt(branchInput.value);

        if (depth < 1 || branch < 1) { alert("Masukkan angka positif."); return; }

        runBtn.disabled = true;
        globalStatus.textContent = "Sedang membangun struktur katalog...";
        
        setCardState('tree', 'processing');
        setCardState('iterative', 'waiting');
        setCardState('recursive', 'waiting');
        
        await wait(50); 
        
        categoryCount = 0;
        let root;
        try {
            root = buildCatalogTree(0, depth, branch);
            setCardState('tree', 'done', `${categoryCount.toLocaleString()} Kategori`);
            drawCatalogVisual(root, depth, branch);
        } catch (e) {
            setCardState('tree', 'error', 'Memori Penuh');
            runBtn.disabled = false; return;
        }

        globalStatus.textContent = "Menjalankan pencarian Iteratif...";
        setCardState('iterative', 'processing');
        await wait(100);
        
        const t0_iter = performance.now();
        for(let i=0; i<ITERATIONS; i++) dfsIterative(root);
        const t1_iter = performance.now();
        
        const timeIter = (t1_iter - t0_iter); 
        setCardState('iterative', 'done', timeIter.toFixed(2) + " ms");

        globalStatus.textContent = "Menjalankan pencarian Rekursif...";
        setCardState('recursive', 'processing');
        await wait(100);
        
        let timeRec = 0;
        try {
            const t0_rec = performance.now();
            for(let i=0; i<ITERATIONS; i++) dfsRecursive(root);
            const t1_rec = performance.now();
            timeRec = (t1_rec - t0_rec);
            setCardState('recursive', 'done', timeRec.toFixed(2) + " ms");
        } catch (e) {
            timeRec = null;
            setCardState('recursive', 'error', 'Stack Overflow');
        }

        const existingIndex = historyData.findIndex(d => d.n === categoryCount);
        if (existingIndex !== -1) {
            historyData[existingIndex] = { n: categoryCount, iter: timeIter, rec: timeRec };
        } else {
            historyData.push({ n: categoryCount, iter: timeIter, rec: timeRec });
        }

        updateChartWithHistory();
        runBtn.disabled = false;
        globalStatus.textContent = "Simulasi Selesai.";
    }

    resetBtn.addEventListener('click', () => {
        historyData = [{ n: 0, iter: 0, rec: 0 }];
        updateChartWithHistory();
        globalStatus.textContent = "Grafik direset.";
    });

    runBtn.addEventListener('click', runSimulation);
    initChart();
});