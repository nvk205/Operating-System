/**
 * js/ui/rag_svg.js
 * Ve Do thi Cap phat Tai nguyen (Resource-Allocation Graph - RAG) bang SVG thuan
 * theo chuan giao trinh Silberschatz Chuong 8 (bo cuc luong phan Bipartite).
 */

const SVG_NS = "http://www.w3.org/2000/svg";

function createSvgEl(tag, attrs) {
    let el = document.createElementNS(SVG_NS, tag);
    if (attrs) {
        for (let key in attrs) {
            if (Object.prototype.hasOwnProperty.call(attrs, key)) {
                el.setAttribute(key, String(attrs[key]));
            }
        }
    }
    return el;
}

function createArrowMarker(id, color) {
    let marker = createSvgEl("marker", {
        id: id,
        viewBox: "0 0 10 8",
        refX: "8.5",
        refY: "4",
        markerWidth: "7.5",
        markerHeight: "6.5",
        orient: "auto"
    });
    let poly = createSvgEl("polygon", {
        points: "0,0.8 9.5,4 0,7.2 2,4",
        fill: color
    });
    marker.appendChild(poly);
    return marker;
}

function rectBoundaryPoint(cx, cy, hw, hh, dirX, dirY, pad) {
    let ax = Math.abs(dirX);
    let ay = Math.abs(dirY);
    let tx = ax > 0.0001 ? (hw + pad) / ax : 1e9;
    let ty = ay > 0.0001 ? (hh + pad) / ay : 1e9;
    let t = tx < ty ? tx : ty;
    return {
        x: cx + dirX * t,
        y: cy + dirY * t
    };
}

function circleBoundaryPoint(cx, cy, radius, dirX, dirY, pad) {
    let len = Math.sqrt(dirX * dirX + dirY * dirY);
    if (len < 0.0001) len = 1;
    let r = radius + pad;
    return {
        x: cx + (dirX / len) * r,
        y: cy + (dirY / len) * r
    };
}

function computeQuadraticEdge(sx, sy, dx, dy, curveOffset) {
    let vx = dx - sx;
    let vy = dy - sy;
    let len = Math.sqrt(vx * vx + vy * vy);
    if (len < 0.0001) len = 1;
    let nx = -vy / len;
    let ny = vx / len;
    let mx = (sx + dx) / 2;
    let my = (sy + dy) / 2;
    return {
        cx: mx + nx * curveOffset,
        cy: my + ny * curveOffset
    };
}

function drawCurvedEdge(svg, startNode, endNode, curveOffset, styleOpts) {
    let ctrl = computeQuadraticEdge(startNode.x, startNode.y, endNode.x, endNode.y, curveOffset);

    let pStart = startNode.isRect
        ? rectBoundaryPoint(startNode.x, startNode.y, startNode.hw, startNode.hh, ctrl.cx - startNode.x, ctrl.cy - startNode.y, 1)
        : circleBoundaryPoint(startNode.x, startNode.y, startNode.r, ctrl.cx - startNode.x, ctrl.cy - startNode.y, 1);

    let pEnd = endNode.isRect
        ? rectBoundaryPoint(endNode.x, endNode.y, endNode.hw, endNode.hh, ctrl.cx - endNode.x, ctrl.cy - endNode.y, 3)
        : circleBoundaryPoint(endNode.x, endNode.y, endNode.r, ctrl.cx - endNode.x, ctrl.cy - endNode.y, 3);

    let d = "M " + pStart.x.toFixed(1) + " " + pStart.y.toFixed(1)
        + " Q " + ctrl.cx.toFixed(1) + " " + ctrl.cy.toFixed(1)
        + " " + pEnd.x.toFixed(1) + " " + pEnd.y.toFixed(1);

    let pathAttrs = {
        d: d,
        fill: "none",
        stroke: styleOpts.stroke,
        "stroke-width": styleOpts.strokeWidth,
        "marker-end": "url(#" + styleOpts.markerId + ")"
    };
    if (styleOpts.dashArray) {
        pathAttrs["stroke-dasharray"] = styleOpts.dashArray;
    }
    if (styleOpts.opacity !== undefined) {
        pathAttrs["opacity"] = styleOpts.opacity;
    }

    let pathEl = createSvgEl("path", pathAttrs);
    if (styleOpts.tooltip) {
        let titleEl = createSvgEl("title", {});
        titleEl.textContent = styleOpts.tooltip;
        pathEl.appendChild(titleEl);
    }
    svg.appendChild(pathEl);

    if (styleOpts.label) {
        let lx = 0.25 * pStart.x + 0.5 * ctrl.cx + 0.25 * pEnd.x;
        let ly = 0.25 * pStart.y + 0.5 * ctrl.cy + 0.25 * pEnd.y;
        let textLen = styleOpts.label.length;
        let pillW = Math.max(22, textLen * 6.5 + 8);
        let pillH = 15;

        let pill = createSvgEl("rect", {
            x: (lx - pillW / 2).toFixed(1),
            y: (ly - pillH / 2).toFixed(1),
            width: pillW.toFixed(1),
            height: pillH,
            rx: 4,
            fill: styleOpts.labelBg || "#ffffff",
            stroke: styleOpts.stroke,
            "stroke-width": "0.9",
            opacity: styleOpts.opacity !== undefined ? styleOpts.opacity : 0.96
        });
        let lbl = createSvgEl("text", {
            x: lx.toFixed(1),
            y: (ly + 3.5).toFixed(1),
            "text-anchor": "middle",
            "font-size": "10",
            "font-weight": "700",
            fill: styleOpts.labelColor || styleOpts.stroke
        });
        lbl.textContent = styleOpts.label;
        svg.appendChild(pill);
        svg.appendChild(lbl);
    }
}

function truncateLabel(text, maxLen) {
    if (!text) return "";
    if (text.length <= maxLen) return text;
    return text.slice(0, maxLen - 1) + "…";
}

function isVectorAllZero(vec, m) {
    for (let j = 0; j < m; j++) {
        if (vec[j] > 0) return false;
    }
    return true;
}

export function renderResourceAllocationGraph(containerId, systemState, options) {
    let container = document.getElementById(containerId);
    if (!container || !systemState) return;

    let opts = options || {};
    let activeStepLog = opts.activeStepLog || null;
    let waitingQueue = opts.waitingQueue || [];
    let isDeadlocked = (opts.isDeadlocked === true);
    let deadlockedProcesses = opts.deadlockedProcesses || [];
    let showClaimEdges = (opts.showClaimEdges === true);
    let completedFlags = opts.completedFlags || null;

    let n = systemState.n;
    let m = systemState.m;
    let resource = systemState.resource;
    let available = systemState.available;
    let allocation = systemState.allocation;
    let need = systemState.need;

    // 1. Chuan bi tap trang thai cua tung tien trinh
    let deadlockedSet = {};
    for (let d = 0; d < deadlockedProcesses.length; d++) {
        deadlockedSet[deadlockedProcesses[d]] = true;
    }
    if (isDeadlocked === true && deadlockedProcesses.length === 0) {
        for (let q = 0; q < waitingQueue.length; q++) {
            deadlockedSet[waitingQueue[q].processId] = true;
        }
    }

    let waitingMap = {};
    for (let q = 0; q < waitingQueue.length; q++) {
        let w = waitingQueue[q];
        waitingMap[w.processId] = w;
    }

    // Xac dinh danh sach canh Yeu cau (Request Edges: P_i -> R_j)
    let requestEdges = [];
    let hasRequestEdgeMap = {};
    let deadlockedResSet = {};

    for (let i = 0; i < n; i++) {
        let waitItem = waitingMap[i];
        if (waitItem && waitItem.requestVector) {
            for (let j = 0; j < m; j++) {
                if (waitItem.requestVector[j] > 0) {
                    requestEdges.push({
                        pid: i,
                        rid: j,
                        amount: waitItem.requestVector[j],
                        isDeadlockEdge: isDeadlocked && (deadlockedSet[i] === true),
                        label: "x" + waitItem.requestVector[j]
                    });
                    hasRequestEdgeMap[i + "-" + j] = true;
                    if (isDeadlocked && deadlockedSet[i] === true) {
                        deadlockedResSet[j] = true;
                    }
                }
            }
        } else if (activeStepLog && activeStepLog.processId === i && activeStepLog.status === "WAITING") {
            let sCols = activeStepLog.shortageCols || [];
            for (let s = 0; s < sCols.length; s++) {
                let j = sCols[s];
                let needAmt = activeStepLog.needVector ? activeStepLog.needVector[j] : need[i][j];
                requestEdges.push({
                    pid: i,
                    rid: j,
                    amount: needAmt,
                    isDeadlockEdge: false,
                    label: "thiếu " + needAmt
                });
                hasRequestEdgeMap[i + "-" + j] = true;
            }
        } else if (isDeadlocked && deadlockedSet[i] === true) {
            let added = false;
            for (let j = 0; j < m; j++) {
                if (need[i][j] > available[j]) {
                    requestEdges.push({
                        pid: i,
                        rid: j,
                        amount: need[i][j],
                        isDeadlockEdge: true,
                        label: "cần " + need[i][j]
                    });
                    hasRequestEdgeMap[i + "-" + j] = true;
                    deadlockedResSet[j] = true;
                    added = true;
                }
            }
            if (!added) {
                for (let j = 0; j < m; j++) {
                    if (need[i][j] > 0) {
                        requestEdges.push({
                            pid: i,
                            rid: j,
                            amount: need[i][j],
                            isDeadlockEdge: true,
                            label: "cần " + need[i][j]
                        });
                        hasRequestEdgeMap[i + "-" + j] = true;
                        deadlockedResSet[j] = true;
                    }
                }
            }
        }
    }

    // 2. Tinh kich thuoc viewBox tu co gian theo n (toi da 10) va m (toi da 6)
    let width = Math.max(760, Math.max(m * 138, n * 96) + 70);
    let height = 390;

    let resBoxW = m >= 5 ? 88 : 98;
    let resBoxH = 54;
    let topY = 84;
    let bottomY = 314;
    let procR = n >= 9 ? 21 : (n >= 7 ? 23 : 25);

    let resNodes = [];
    let resSpan = width - 130;
    for (let j = 0; j < m; j++) {
        let rx = m === 1 ? width / 2 : (65 + (j * resSpan) / (m - 1));
        resNodes[j] = {
            id: j,
            x: rx,
            y: topY,
            hw: resBoxW / 2,
            hh: resBoxH / 2,
            isRect: true
        };
    }

    let procNodes = [];
    let procSpan = width - 110;
    for (let i = 0; i < n; i++) {
        let px = n === 1 ? width / 2 : (55 + (i * procSpan) / (n - 1));
        procNodes[i] = {
            id: i,
            x: px,
            y: bottomY,
            r: procR,
            isRect: false
        };
    }

    // 3. Khoi tao SVG & Markers
    container.innerHTML = "";
    let svg = createSvgEl("svg", {
        viewBox: "0 0 " + width + " " + height,
        width: "100%",
        preserveAspectRatio: "xMidYMid meet",
        class: "rag-svg-canvas",
        role: "img",
        "aria-label": "Đồ thị Cấp phát Tài nguyên (Resource-Allocation Graph)"
    });

    let defs = createSvgEl("defs", {});
    defs.appendChild(createArrowMarker("rag-arrow-assign", "#2563eb"));
    defs.appendChild(createArrowMarker("rag-arrow-request", "#ea580c"));
    defs.appendChild(createArrowMarker("rag-arrow-claim", "#94a3b8"));
    defs.appendChild(createArrowMarker("rag-arrow-return", "#16a34a"));
    defs.appendChild(createArrowMarker("rag-arrow-deadlock", "#dc2626"));
    svg.appendChild(defs);

    // Tieu de phan lop nhe trong SVG
    let topLabel = createSvgEl("text", {
        x: 16,
        y: 18,
        "font-size": "11",
        "font-weight": "700",
        fill: "#64748b"
    });
    topLabel.textContent = "TÀI NGUYÊN (Resources)";
    svg.appendChild(topLabel);

    let botLabel = createSvgEl("text", {
        x: 16,
        y: height - 10,
        "font-size": "11",
        "font-weight": "700",
        fill: "#64748b"
    });
    botLabel.textContent = "TIẾN TRÌNH (Processes)";
    svg.appendChild(botLabel);

    // 4. Ve cac canh (thu tu: Claim -> Assignment -> Request -> Return / Deadlock edges tren cung)
    if (showClaimEdges === true) {
        for (let i = 0; i < n; i++) {
            let isStepDone = (activeStepLog && activeStepLog.finishState && activeStepLog.finishState[i] === true);
            if (isStepDone) continue;
            for (let j = 0; j < m; j++) {
                if (need[i][j] > 0) {
                    let offset = hasRequestEdgeMap[i + "-" + j] ? 28 : 14;
                    let pName = systemState.processNames[i] || ("P" + i);
                    let rName = systemState.resourceNames[j] || ("R" + j);
                    drawCurvedEdge(svg, procNodes[i], resNodes[j], offset, {
                        stroke: "#94a3b8",
                        strokeWidth: 1.5,
                        markerId: "rag-arrow-claim",
                        dashArray: "5,4",
                        opacity: 0.85,
                        label: "N:" + need[i][j],
                        labelColor: "#64748b",
                        tooltip: "Claim Edge: " + pName + " có thể cần thêm " + need[i][j] + " " + rName
                    });
                }
            }
        }
    }

    let deadlockAssignEdges = [];
    let returnAssignEdges = [];
    for (let i = 0; i < n; i++) {
        let isFinishedInStep = (activeStepLog && activeStepLog.finishState && activeStepLog.finishState[i] === true);
        let isJustSelectedInStep = (activeStepLog && activeStepLog.processId === i && activeStepLog.status === "SELECTED");

        for (let j = 0; j < m; j++) {
            let allocAmt = allocation[i][j];
            if (allocAmt > 0) {
                let isDlAssign = isDeadlocked && (deadlockedSet[i] === true) && (deadlockedResSet[j] === true || Object.keys(deadlockedResSet).length === 0);
                let pName = systemState.processNames[i] || ("P" + i);
                let rName = systemState.resourceNames[j] || ("R" + j);

                if (isDlAssign) {
                    deadlockAssignEdges.push({ i: i, j: j, allocAmt: allocAmt, pName: pName, rName: rName });
                } else if (isJustSelectedInStep) {
                    returnAssignEdges.push({ i: i, j: j, allocAmt: allocAmt, pName: pName, rName: rName });
                } else if (isFinishedInStep) {
                    // Tien trinh da hoan thanh truoc do: lam mo net dut mau xam nhat, an nhan so luong
                    drawCurvedEdge(svg, resNodes[j], procNodes[i], 14, {
                        stroke: "#94a3b8",
                        strokeWidth: 1.3,
                        markerId: "rag-arrow-claim",
                        dashArray: "4,4",
                        opacity: 0.22,
                        label: "",
                        tooltip: pName + " đã hoàn thành và trả lại " + allocAmt + " " + rName + " về Work"
                    });
                } else {
                    drawCurvedEdge(svg, resNodes[j], procNodes[i], 14, {
                        stroke: "#2563eb",
                        strokeWidth: 1.9,
                        markerId: "rag-arrow-assign",
                        label: "x" + allocAmt,
                        tooltip: "Assignment Edge: " + rName + " đang cấp " + allocAmt + " thể hiện cho " + pName
                    });
                }
            }
        }
    }

    let deadlockReqEdges = [];
    for (let e = 0; e < requestEdges.length; e++) {
        let edge = requestEdges[e];
        let pName = systemState.processNames[edge.pid] || ("P" + edge.pid);
        let rName = systemState.resourceNames[edge.rid] || ("R" + edge.rid);
        if (edge.isDeadlockEdge) {
            deadlockReqEdges.push(edge);
        } else {
            drawCurvedEdge(svg, procNodes[edge.pid], resNodes[edge.rid], 14, {
                stroke: "#ea580c",
                strokeWidth: 2.2,
                markerId: "rag-arrow-request",
                label: edge.label,
                tooltip: "Request Edge: " + pName + " đang chờ " + edge.amount + " " + rName
            });
        }
    }

    // Ve cac canh tra tai nguyen mau xanh la (P_i -> R_j) khi P_i vua duoc chon o buoc hien tai
    for (let k = 0; k < returnAssignEdges.length; k++) {
        let ret = returnAssignEdges[k];
        drawCurvedEdge(svg, procNodes[ret.i], resNodes[ret.j], 14, {
            stroke: "#16a34a",
            strokeWidth: 2.4,
            markerId: "rag-arrow-return",
            dashArray: "5,3",
            label: "+" + ret.allocAmt + " trả",
            labelBg: "#f0fdf4",
            labelColor: "#15803d",
            tooltip: "Thu hồi: " + ret.pName + " vừa hoàn thành và trả +" + ret.allocAmt + " " + ret.rName + " về Work"
        });
    }

    // Ve cac canh Deadlock do dam noi bat tren cung
    for (let k = 0; k < deadlockAssignEdges.length; k++) {
        let de = deadlockAssignEdges[k];
        drawCurvedEdge(svg, resNodes[de.j], procNodes[de.i], 14, {
            stroke: "#dc2626",
            strokeWidth: 2.8,
            markerId: "rag-arrow-deadlock",
            label: "x" + de.allocAmt,
            labelBg: "#fef2f2",
            tooltip: "DEADLOCK Assignment: " + de.rName + " bị " + de.pName + " giữ (" + de.allocAmt + ") trong vòng chờ!"
        });
    }
    for (let k = 0; k < deadlockReqEdges.length; k++) {
        let re = deadlockReqEdges[k];
        let pName = systemState.processNames[re.pid] || ("P" + re.pid);
        let rName = systemState.resourceNames[re.rid] || ("R" + re.rid);
        drawCurvedEdge(svg, procNodes[re.pid], resNodes[re.rid], 14, {
            stroke: "#dc2626",
            strokeWidth: 2.8,
            markerId: "rag-arrow-deadlock",
            label: re.label,
            labelBg: "#fef2f2",
            tooltip: "DEADLOCK Request: " + pName + " chờ vô hạn " + re.amount + " " + rName
        });
    }

    // 5. Ve dinh Tai nguyen (Hinh chu nhat + cac cham the hien Available/Work vs Allocated)
    let isStepMode = (activeStepLog !== null && activeStepLog !== undefined);
    for (let j = 0; j < m; j++) {
        let node = resNodes[j];
        let totalInst = resource[j];
        let availInst = (isStepMode && activeStepLog.workAfter) ? activeStepLog.workAfter[j] : available[j];
        let usedInst = totalInst - availInst;
        if (usedInst < 0) usedInst = 0;

        let workDelta = 0;
        if (isStepMode && activeStepLog.status === "SELECTED" && activeStepLog.workBefore) {
            workDelta = availInst - activeStepLog.workBefore[j];
        }

        let rFullName = systemState.resourceNames[j] || ("R" + j);
        let isResDeadlocked = isDeadlocked && (deadlockedResSet[j] === true);
        let isShortage = false;
        if (isStepMode && activeStepLog.status === "WAITING" && activeStepLog.shortageCols) {
            for (let s = 0; s < activeStepLog.shortageCols.length; s++) {
                if (activeStepLog.shortageCols[s] === j) {
                    isShortage = true;
                    break;
                }
            }
        }
        let isReclaimed = (!isResDeadlocked && !isShortage && workDelta > 0);

        let rectStroke = isResDeadlocked
            ? "#dc2626"
            : (isShortage ? "#dc2626" : (isReclaimed ? "#16a34a" : "#334155"));
        let rectFill = isResDeadlocked
            ? "#fef2f2"
            : (isShortage ? "#fef2f2" : (isReclaimed ? "#f0fdf4" : "#f8fafc"));
        let rectStrokeW = (isResDeadlocked || isShortage || isReclaimed) ? "2.4" : "1.8";

        let g = createSvgEl("g", {});
        let title = createSvgEl("title", {});
        title.textContent = rFullName + " (R" + j + ") — " + (isStepMode ? "Work: " : "Rảnh: ") + availInst + " / Tổng: " + totalInst + " (Đang giữ: " + usedInst + ")";
        g.appendChild(title);

        let rect = createSvgEl("rect", {
            x: (node.x - node.hw).toFixed(1),
            y: (node.y - node.hh).toFixed(1),
            width: resBoxW,
            height: resBoxH,
            rx: 6,
            fill: rectFill,
            stroke: rectStroke,
            "stroke-width": rectStrokeW
        });
        g.appendChild(rect);

        // Nhan ten tai nguyen phia tren hop
        let resTitle = createSvgEl("text", {
            x: node.x.toFixed(1),
            y: (node.y - node.hh - 6).toFixed(1),
            "text-anchor": "middle",
            "font-size": "11.5",
            "font-weight": "700",
            fill: (isResDeadlocked || isShortage) ? "#991b1b" : (isReclaimed ? "#15803d" : "#0f172a")
        });
        resTitle.textContent = truncateLabel("R" + j + ": " + rFullName, 14);
        g.appendChild(resTitle);

        // Ve cac cham tron nho dai dien cho so the hien ben trong hinh chu nhat
        let maxDots = 12;
        let dotCount = totalInst <= maxDots ? totalInst : maxDots;
        let usedDots = usedInst;
        if (totalInst > maxDots && totalInst > 0) {
            usedDots = Math.round((usedInst / totalInst) * maxDots);
        }

        if (dotCount === 0) {
            let emptyTxt = createSvgEl("text", {
                x: node.x.toFixed(1),
                y: (node.y + 4).toFixed(1),
                "text-anchor": "middle",
                "font-size": "10",
                fill: "#94a3b8"
            });
            emptyTxt.textContent = "0";
            g.appendChild(emptyTxt);
        } else {
            let cols = dotCount <= 4 ? dotCount : (dotCount <= 8 ? 4 : 6);
            let rows = Math.ceil(dotCount / cols);
            let spacingX = cols >= 6 ? 13 : 16;
            let spacingY = 14;
            let dotR = cols >= 6 ? 4 : 4.6;
            let startY = node.y - ((rows - 1) * spacingY) / 2 - 4;

            for (let idx = 0; idx < dotCount; idx++) {
                let rIdx = Math.floor(idx / cols);
                let cIdx = idx % cols;
                let itemsInRow = (rIdx === rows - 1 && dotCount % cols !== 0) ? (dotCount % cols) : cols;
                let rowStartX = node.x - ((itemsInRow - 1) * spacingX) / 2;
                let dx = rowStartX + cIdx * spacingX;
                let dy = startY + rIdx * spacingY;

                let isAllocatedDot = idx < usedDots;
                let dotAttrs = {
                    cx: dx.toFixed(1),
                    cy: dy.toFixed(1),
                    r: dotR,
                    fill: isAllocatedDot ? (isResDeadlocked ? "#dc2626" : "#2563eb") : "#dcfce7",
                    stroke: isAllocatedDot ? (isResDeadlocked ? "#991b1b" : "#1d4ed8") : "#16a34a",
                    "stroke-width": "1.3"
                };
                g.appendChild(createSvgEl("circle", dotAttrs));
            }
        }

        // Thong so Work / Ranh nho duoi day hop
        let statTxt = createSvgEl("text", {
            x: node.x.toFixed(1),
            y: (node.y + node.hh - 5).toFixed(1),
            "text-anchor": "middle",
            "font-size": "9.5",
            "font-weight": "700",
            fill: (availInst === 0 || isShortage) ? "#b91c1c" : "#334155"
        });
        if (isStepMode) {
            statTxt.textContent = "Work: " + availInst + "/" + totalInst;
            if (workDelta > 0) {
                let deltaSpan = createSvgEl("tspan", {
                    fill: "#15803d",
                    "font-weight": "800"
                });
                deltaSpan.textContent = " (+" + workDelta + ")";
                statTxt.appendChild(deltaSpan);
            }
        } else {
            statTxt.textContent = "Rảnh " + availInst + "/" + totalInst;
        }
        g.appendChild(statTxt);

        svg.appendChild(g);
    }

    // 6. Ve dinh Tien trinh (Hinh tron + trang thai mau sac)
    for (let i = 0; i < n; i++) {
        let node = procNodes[i];
        let pFullName = systemState.processNames[i] || ("P" + i);

        let isDone = isVectorAllZero(need[i], m);
        if (completedFlags && completedFlags[i] === true) isDone = true;
        if (activeStepLog && activeStepLog.finishState && activeStepLog.finishState[i] === true) isDone = true;

        let isSelected = (activeStepLog && activeStepLog.processId === i && activeStepLog.status === "SELECTED");
        let isWaiting = (waitingMap[i] !== undefined) || (activeStepLog && activeStepLog.processId === i && activeStepLog.status === "WAITING");
        let isProcDeadlocked = isDeadlocked && (deadlockedSet[i] === true);

        let fill = "#ffffff";
        let stroke = "#475569";
        let strokeW = "2";
        let opacity = "1";
        let activeStatusTag = "";
        let statusColor = "#475569";

        if (isProcDeadlocked) {
            fill = "#fee2e2";
            stroke = "#dc2626";
            strokeW = "3";
            activeStatusTag = "Deadlock";
            statusColor = "#b91c1c";
        } else if (isSelected) {
            fill = "#dcfce7";
            stroke = "#16a34a";
            strokeW = "3";
            activeStatusTag = "Selected";
            statusColor = "#15803d";
        } else if (isWaiting) {
            fill = "#fef3c7";
            stroke = "#d97706";
            strokeW = "2.5";
            activeStatusTag = "Waiting";
            statusColor = "#b45309";
        } else if (isDone) {
            fill = "#f0fdf4";
            stroke = "#86efac";
            strokeW = "2";
            opacity = "0.85";
        }

        let g = createSvgEl("g", { opacity: opacity });
        let title = createSvgEl("title", {});
        let tooltipStatus = activeStatusTag || (isDone ? "Done" : "Đang chạy");
        title.textContent = pFullName + " (P" + i + ") — " + tooltipStatus;
        g.appendChild(title);

        let circle = createSvgEl("circle", {
            cx: node.x.toFixed(1),
            cy: node.y.toFixed(1),
            r: node.r,
            fill: fill,
            stroke: stroke,
            "stroke-width": strokeW
        });
        g.appendChild(circle);

        let pText = createSvgEl("text", {
            x: node.x.toFixed(1),
            y: (isDone && !isProcDeadlocked ? node.y + 1 : node.y + 4).toFixed(1),
            "text-anchor": "middle",
            "font-size": n >= 9 ? "11.5" : "12.5",
            "font-weight": "700",
            fill: isProcDeadlocked ? "#991b1b" : "#0f172a"
        });
        pText.textContent = "P" + i;
        g.appendChild(pText);

        if (isDone && !isProcDeadlocked) {
            let doneSub = createSvgEl("text", {
                x: node.x.toFixed(1),
                y: (node.y + 13).toFixed(1),
                "text-anchor": "middle",
                "font-size": "9",
                "font-weight": "700",
                fill: "#15803d"
            });
            doneSub.textContent = "Done";
            g.appendChild(doneSub);
        }

        // Chi giu Done ben trong vong tron; ben duoi chi hien ten day du hoac trang thai noi bat (Selected/Waiting/Deadlock)
        let hasCustomName = (pFullName !== ("P" + i));
        let nextLineY = node.y + node.r + 13;
        if (hasCustomName) {
            let nameCap = createSvgEl("text", {
                x: node.x.toFixed(1),
                y: nextLineY.toFixed(1),
                "text-anchor": "middle",
                "font-size": "10",
                "font-weight": "600",
                fill: "#475569"
            });
            nameCap.textContent = truncateLabel(pFullName, 14);
            g.appendChild(nameCap);
            nextLineY = nextLineY + 12;
        }
        if (activeStatusTag !== "") {
            let statusCap = createSvgEl("text", {
                x: node.x.toFixed(1),
                y: nextLineY.toFixed(1),
                "text-anchor": "middle",
                "font-size": "10",
                "font-weight": "700",
                fill: statusColor
            });
            statusCap.textContent = activeStatusTag;
            g.appendChild(statusCap);
        }

        svg.appendChild(g);
    }

    container.appendChild(svg);
}
