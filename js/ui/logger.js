/**
 * js/ui/logger.js
 * Hien thi giai thich chi tiet tung buoc ra khung nhat ky (Logger).
 */

export function clearLogPanel() {
    let container = document.getElementById("sim-log-list");
    if (container) {
        container.innerHTML = '<div class="log-empty">Chưa có bước chạy nào. Nhấn <strong>Kiểm tra an toàn</strong> hoặc gửi một <strong>Yêu cầu tài nguyên</strong> để bắt đầu.</div>';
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
