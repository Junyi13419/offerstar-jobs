// ===== 联系我们页交互 =====

// 轻提示（与主页 app.js 中的 showToast 保持一致）
function showToast(msg) {
    let wrap = document.querySelector('.toast-wrap');
    if (!wrap) {
        wrap = document.createElement('div');
        wrap.className = 'toast-wrap';
        document.body.appendChild(wrap);
    }
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = msg;
    wrap.appendChild(toast);
    setTimeout(() => {
        toast.classList.add('out');
        setTimeout(() => toast.remove(), 300);
    }, 2000);
}

document.addEventListener('DOMContentLoaded', () => {
    // 复制联系方式
    document.querySelectorAll('.contact-copy').forEach(btn => {
        btn.addEventListener('click', async () => {
            const text = btn.getAttribute('data-copy');
            try {
                await navigator.clipboard.writeText(text);
                showToast(`已复制：${text}`);
            } catch (e) {
                // 剪贴板 API 不可用时降级到 execCommand
                const ta = document.createElement('textarea');
                ta.value = text;
                ta.style.position = 'fixed';
                ta.style.opacity = '0';
                document.body.appendChild(ta);
                ta.select();
                const ok = document.execCommand('copy');
                ta.remove();
                showToast(ok ? `已复制：${text}` : `复制失败，请手动复制：${text}`);
            }
            btn.textContent = '已复制 ✓';
            setTimeout(() => { btn.textContent = '复制'; }, 1600);
        });
    });

    // 导航菜单交互（外链放行，站内页跳转）
    const menu = document.querySelector('.nav-menu');
    if (!menu) return;
    menu.addEventListener('click', (e) => {
        const item = e.target.closest('.nav-menu a');
        if (!item) return;
        const name = item.textContent.trim();
        const action = item.getAttribute('data-nav');

        if (item.target === '_blank') {
            showToast(`正在打开「${name}」页面，请在新标签页查看`);
            return;
        }
        if (action === 'current') {
            e.preventDefault();
            showToast('当前已在联系我们页面');
        } else if (action === 'page') {
            showToast(`正在打开「${name}」页面`);
        }
    });
});
