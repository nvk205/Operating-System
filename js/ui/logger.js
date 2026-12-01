/**
 * js/ui/logger.js
 * Hien thi giai thich chi tiet tung buoc ra khung nhat ky (Logger).
 */

export function clearLogPanel() {
    let container = document.getElementById("sim-log-list");
    if (container) {
        container.innerHTML = '<div class="log-empty">Nhấn <strong>Kiểm tra an toàn</strong> hoặc gửi một <strong>Yêu cầu tài nguyên</strong> để xem giải thích từng bước.</div>';
    }
}

export function renderLogHeader(type, text) {
    let container = document.getElementById("sim-log-list");
    if (!container) return;

    let cls = "log-item log-info";
    if (type === "success") cls = "log-item log-success";
    if (type === "danger") cls = "log-item log-danger";
    if (type === "warning") cls = "log-item log-warning";

    container.innerHTML = '<div class="' + cls + '">' + text + '</div>';
}

export function renderStepLogsUpTo(stepLogs, currentStepIndex, headerHtml) {
    let container = document.getElementById("sim-log-list");
    if (!container) return;

    let html = "";
    if (headerHtml) {
        html = html + headerHtml;
    }

    if (!stepLogs || stepLogs.length === 0 || currentStepIndex < 0) {
        if (html === "") {
            clearLogPanel();
            return;
        }
        container.innerHTML = html;
        return;
    }

    let limit = currentStepIndex;
    if (limit >= stepLogs.length) {
        limit = stepLogs.length - 1;
    }

    for (let i = 0; i <= limit; i++) {
        let log = stepLogs[i];
        let isCurrent = (i === limit);
        let statusCls = log.status === "SELECTED" ? "log-success" : "log-waiting";
        let activeCls = isCurrent ? " log-current" : "";

        html = html
            + '<div class="log-item ' + statusCls + activeCls + '">'
            + '<div class="log-meta"><strong>Bước ' + log.step + '</strong> (Vòng ' + log.pass + ' — Xét P' + log.processId + ')</div>'
            + '<div class="log-formula">' + log.comparisonText + '</div>'
            + '<div class="log-reason">' + log.reason + '</div>'
            + '</div>';
    }

    container.innerHTML = html;
    container.scrollTop = container.scrollHeight;
}

export function clearLiveLogPanel(domainMeta) {
    let container = document.getElementById("sim-log-list");
    if (!container) return;
    let domainLabel = (domainMeta && domainMeta.domainLabel) ? domainMeta.domainLabel : "Hệ điều hành";
    container.innerHTML = '<div class="log-empty">Chế độ <strong>Live Scheduler</strong> (' + domainLabel + '). Nhấn <strong>Next Tick</strong> hoặc <strong>Auto Tick (Play)</strong> để bắt đầu mô phỏng theo nhịp.</div>';
}

export function renderLiveTickLogs(tickLogs, domainMeta) {
    let container = document.getElementById("sim-log-list");
    if (!container) return;

    if (!tickLogs || tickLogs.length === 0) {
        clearLiveLogPanel(domainMeta);
        return;
    }

    let html = "";
    for (let i = 0; i < tickLogs.length; i++) {
        let log = tickLogs[i];
        let isLatest = (i === tickLogs.length - 1);
        let cls = "log-item log-success";
        if (log.statusType === "warning") cls = "log-item log-waiting";
        if (log.statusType === "danger") cls = "log-item log-danger";
        if (isLatest) cls = cls + " log-current";

        let modeTag = log.useBanker ? "[Banker]" : "[Naive]";
        let outcomeLabel = log.outcome;
        if (log.outcome === "COMPLETED") outcomeLabel = "HOÀN THÀNH";
        else if (log.outcome === "GRANTED") outcomeLabel = "CHẤP THUẬN";
        else if (log.outcome === "WAIT") outcomeLabel = "TẠM CHỜ";
        else if (log.outcome === "ROLLBACK") outcomeLabel = "ROLLBACK";
        else if (log.outcome === "DEADLOCKED") outcomeLabel = "DEADLOCK";

        html = html
            + '<div class="' + cls + '">'
            + '<div class="log-meta"><strong>Tick #' + log.tick + '</strong> ' + modeTag + ' — ' + log.processName + ' [' + outcomeLabel + ']</div>'
            + '<div class="log-reason">' + log.explanation + '</div>'
            + '</div>';
    }

    container.innerHTML = html;
    container.scrollTop = container.scrollHeight;
}
