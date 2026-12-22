
import { createClient } from
"https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://enptcbqpdsqwbroybojk.supabase.co/rest/v1/";
const SUPABASE_KEY = "sb_publishable_mDUnLNChrpYt68u32_JFUw_HRVafXBx";

const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

const grid = document.getElementById("videoGrid");

async function carregarVideos() {
    const { data: videos, error } = await supabase
        .from("library_videos")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        grid.textContent = "Erro ao carregar biblioteca.";
        console.error(error);
        return;
    }

    grid.innerHTML = "";

    videos.forEach(video => {
        const card = document.createElement("div");
        card.className = "video-card";

        const img = document.createElement("img");
        img.src = video.cover_url || "";
        img.alt = video.title;

        const title = document.createElement("h3");
        title.textContent = video.title;

        const description = document.createElement("p");
        description.textContent = video.description || "";

        card.append(img, title, description);

        card.onclick = () => assistir(video);

        grid.appendChild(card);
    });
}

async function assistir(video) {
    const { data, error } = await supabase.storage
        .from("private-videos")
        .createSignedUrl(video.storage_path, 3600);

    if (error) {
        alert("Não foi possível abrir o vídeo.");
        return;
    }

    const player = document.createElement("video");
    player.src = data.signedUrl;
    player.controls = true;
    player.autoplay = true;
    player.style.width = "100%";
    player.style.maxHeight = "70vh";

    const janela = document.createElement("div");
    janela.style.cssText =
        "position:fixed;inset:0;background:#000e;z-index:9999;" +
        "display:grid;place-items:center;padding:20px";

    const fechar = document.createElement("button");
    fechar.textContent = "Fechar";
    fechar.onclick = () => {
        player.pause();
        janela.remove();
    };

    const conteudo = document.createElement("div");
    conteudo.append(player, fechar);
    janela.append(conteudo);
    document.body.append(janela);
}

document.getElementById("searchInput")
    .addEventListener("input", e => {
        const termo = e.target.value.toLowerCase();

        document.querySelectorAll(".video-card")
            .forEach(card => {
                card.style.display =
                    card.textContent.toLowerCase().includes(termo)
                    ? "" : "none";
            });
    });

document.getElementById("logoutBtn")
    .onclick = async () => {
        await supabase.auth.signOut();
        location.reload();
    };

async function iniciar() {
    const { data } = await supabase.auth.getSession();

    if (!data.session) {
        location.href = "login.html";
        return;
    }

    carregarVideos();
}

iniciar();
