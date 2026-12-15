// ===== 通用文档页交互（定价/教程/简历/网申） =====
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
    }, 2200);
}

document.addEventListener('DOMContentLoaded', () => {
    // 联系方式一键复制
    document.querySelectorAll('.contact-copy').forEach(btn => {
        btn.addEventListener('click', async () => {
            const text = btn.getAttribute('data-copy');
            try {
                await navigator.clipboard.writeText(text);
                showToast(`已复制：${text}`);
            } catch (e) {
                const ta = document.createElement('textarea');
                ta.value = text;
                ta.style.position = 'fixed';
                ta.style.opacity = '0';
                document.body.appendChild(ta);
                ta.select();
                const ok = document.execCommand('copy');
                ta.remove();
                showToast(ok ? `已复制：${text}` : `请手动复制：${text}`);
            }
            const old = btn.textContent;
            btn.textContent = '已复制 ✓';
            setTimeout(() => { btn.textContent = old; }, 1600);
        });
    });

    // 导航交互：外链放行并提示，站内页正常跳转
    const menu = document.querySelector('.nav-menu');
    if (menu) {
        menu.addEventListener('click', (e) => {
            const item = e.target.closest('.nav-menu a');
            if (!item) return;
            const name = item.textContent.trim();
        if (item.target === '_blank') {
            showToast(`正在打开「${name}」，请在新标签页查看`);
        } else if (item.getAttribute('data-nav') === 'current') {
            e.preventDefault();
            showToast(`当前已在「${name}」页面`);
        }
        });
    }

    // FAQ 点击反馈（details 本身可展开，这里仅做轻提示）
    document.querySelectorAll('.faq-q').forEach(q => {
        q.addEventListener('click', () => {
            // 展开/收起由 details 原生处理
        });
    });

    // 页面内 data-toast 元素点击提示（如"去试用/去充值"等占位按钮）
    document.querySelectorAll('[data-toast]').forEach(el => {
        el.addEventListener('click', (e) => {
            if (el.getAttribute('href') === '#') e.preventDefault();
            showToast(el.getAttribute('data-toast'));
        });
    });
});
