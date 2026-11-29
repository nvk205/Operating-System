/**
 * js/ui/charts.js
 * Ve bieu do cot nhom (Tab 3A: Contention Benchmark) va bieu do duong
 * (Tab 3B: Scalability O(m * n^2)) bang HTML5 Canvas thuan.
 */

function setupCanvasHiDPI(canvas) {
    if (!canvas) return null;
    let dpr = window.devicePixelRatio || 1;
    let rect = canvas.getBoundingClientRect();
    let width = rect.width > 0 ? rect.width : 540;
    let height = 270;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    let ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);
    return { ctx: ctx, width: width, height: height };
}

export function drawContentionChart(canvasId, rows, metricKey, unitSuffix) {
    let canvas = document.getElementById(canvasId);
    let setup = setupCanvasHiDPI(canvas);
    if (!setup || !rows || rows.length === 0) return;

    let ctx = setup.ctx;
    let w = setup.width;
    let h = setup.height;

    ctx.clearRect(0, 0, w, h);

    let padLeft = 46;
    let padRight = 16;
    let padTop = 34;
    let padBottom = 42;
    let plotW = w - padLeft - padRight;
    let plotH = h - padTop - padBottom;

    let levels = ["LOW", "MEDIUM", "HIGH"];
    let levelNames = ["Tải nhẹ (LOW)", "Tải trung bình (MED)", "Tải cao (HIGH)"];
    let strategies = [
        { id: "banker", label: "Banker", color: "#16a34a" },
        { id: "naive", label: "Naive", color: "#dc2626" },
        { id: "prevention", label: "Prevention", color: "#d97706" },
        { id: "detection", label: "Detection", color: "#2563eb" }
    ];

    // Tim gia tri max tren truc Y
    let maxVal = 100;
    if (metricKey === "avgOpsPerRequest" || metricKey === "avgKillsPerTrial") {
        maxVal = 1;
        for (let i = 0; i < rows.length; i++) {
            if (rows[i][metricKey] > maxVal) {
                maxVal = rows[i][metricKey];
            }
        }
        maxVal = maxVal * 1.18;
    }

    // Ve luoi ngang & truc Y
    ctx.font = "11px sans-serif";
    ctx.fillStyle = "#64748b";
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;

    let gridCount = 4;
    for (let g = 0; g <= gridCount; g++) {
        let ratio = g / gridCount;
        let y = padTop + plotH - (ratio * plotH);
        let valLabel = (maxVal * ratio).toFixed(maxVal <= 10 ? 1 : 0) + unitSuffix;

        ctx.beginPath();
        ctx.moveTo(padLeft, y);
        ctx.lineTo(padLeft + plotW, y);
        ctx.stroke();

        ctx.textAlign = "right";
        ctx.fillText(valLabel, padLeft - 6, y + 4);
    }

    // Ve chu giai (Legend) phia tren
    let legendX = padLeft;
    for (let s = 0; s < strategies.length; s++) {
        ctx.fillStyle = strategies[s].color;
        ctx.fillRect(legendX, 8, 11, 11);
        ctx.fillStyle = "#1e293b";
        ctx.textAlign = "left";
        ctx.fillText(strategies[s].label, legendX + 15, 18);
        legendX = legendX + 86;
    }

    // Ve tung nhom cot theo 3 muc tai
    let groupWidth = plotW / levels.length;
    let barWidth = Math.min(24, (groupWidth - 26) / strategies.length);

    for (let l = 0; l < levels.length; l++) {
        let groupCenterX = padLeft + (l + 0.5) * groupWidth;
        let totalBarsW = barWidth * strategies.length + 4 * (strategies.length - 1);
        let startX = groupCenterX - totalBarsW / 2;

        for (let s = 0; s < strategies.length; s++) {
            let val = 0;
            for (let r = 0; r < rows.length; r++) {
                if (rows[r].level === levels[l] && rows[r].strategyId === strategies[s].id) {
                    val = rows[r][metricKey];
                    break;
                }
            }

            let barH = maxVal > 0 ? ((val / maxVal) * plotH) : 0;
            let bx = startX + s * (barWidth + 4);
            let by = padTop + plotH - barH;

            ctx.fillStyle = strategies[s].color;
            ctx.fillRect(bx, by, barWidth, barH);

            ctx.fillStyle = "#0f172a";
            ctx.textAlign = "center";
            ctx.font = "10px sans-serif";
            ctx.fillText(String(val), bx + barWidth / 2, by - 4);
        }

        ctx.fillStyle = "#1e293b";
        ctx.font = "bold 11px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(levelNames[l], groupCenterX, padTop + plotH + 20);
    }
}

export function drawScalabilityChart(canvasId, rows) {
    let canvas = document.getElementById(canvasId);
    let setup = setupCanvasHiDPI(canvas);
    if (!setup || !rows || rows.length === 0) return;

    let ctx = setup.ctx;
    let w = setup.width;
    let h = setup.height;

    ctx.clearRect(0, 0, w, h);

    let padLeft = 52;
    let padRight = 22;
    let padTop = 34;
    let padBottom = 42;
    let plotW = w - padLeft - padRight;
    let plotH = h - padTop - padBottom;

    let maxOps = 10;
    for (let i = 0; i < rows.length; i++) {
        if (rows[i].bankerOps > maxOps) maxOps = rows[i].bankerOps;
    }
    maxOps = maxOps * 1.15;

    ctx.font = "11px sans-serif";
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;

    for (let g = 0; g <= 4; g++) {
        let ratio = g / 4;
        let y = padTop + plotH - ratio * plotH;
        ctx.beginPath();
        ctx.moveTo(padLeft, y);
        ctx.lineTo(padLeft + plotW, y);
        ctx.stroke();

        ctx.fillStyle = "#64748b";
        ctx.textAlign = "right";
        ctx.fillText(Math.round(maxOps * ratio) + " ops", padLeft - 6, y + 4);
    }

    let series = [
        { key: "bankerOps", label: "Banker O(m*n²)", color: "#dc2626" },
        { key: "detectionOps", label: "Detection (định kỳ)", color: "#2563eb" },
        { key: "directOps", label: "Naive / Prevention O(m)", color: "#16a34a" }
    ];

    let lx = padLeft;
    for (let s = 0; s < series.length; s++) {
        ctx.fillStyle = series[s].color;
        ctx.fillRect(lx, 8, 12, 12);
        ctx.fillStyle = "#1e293b";
        ctx.textAlign = "left";
        ctx.fillText(series[s].label, lx + 16, 18);
        lx = lx + 148;
    }

    let stepX = rows.length > 1 ? (plotW / (rows.length - 1)) : plotW;

    for (let i = 0; i < rows.length; i++) {
        let x = padLeft + i * stepX;
        ctx.fillStyle = "#1e293b";
        ctx.textAlign = "center";
        ctx.fillText("n=" + rows[i].n, x, padTop + plotH + 20);
    }

    for (let s = 0; s < series.length; s++) {
        let ser = series[s];
        ctx.strokeStyle = ser.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();

        for (let i = 0; i < rows.length; i++) {
            let x = padLeft + i * stepX;
            let val = rows[i][ser.key];
            let y = padTop + plotH - ((val / maxOps) * plotH);
            if (i === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        }
        ctx.stroke();

        for (let i = 0; i < rows.length; i++) {
            let x = padLeft + i * stepX;
            let val = rows[i][ser.key];
            let y = padTop + plotH - ((val / maxOps) * plotH);
            ctx.fillStyle = ser.color;
            ctx.beginPath();
            ctx.arc(x, y, 4, 0, Math.PI * 2);
            ctx.fill();
        }
    }
}
