
import { createClient } from
"https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

// CONEXÃO COM SUPABASE
const SUPABASE_URL = "https://enptcbqpdsqwbroybojk.supabase.co";
const SUPABASE_KEY = "sb_publishable_mDUnLNChrpYt68u32_JFUw_HRVafXBx";

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// ELEMENTOS DA PÁGINA
const videoGrid = document.getElementById("videoGrid");
const searchInput = document.getElementById("searchInput");
const logoutBtn = document.getElementById("logoutBtn");

const adminPanel = document.getElementById("adminPanel");
const adminNavBtn = document.getElementById("adminNavBtn");
const uploadForm = document.getElementById("uploadForm");
const uploadMessage = document.getElementById("uploadMessage");
const uploadButton = document.getElementById("uploadButton");
const adminVideoList = document.getElementById("adminVideoList");

let videos = [];
let currentRole = null;

// VERIFICAR LOGIN E PERMISSÃO
async function checkAccess() {
    const { data, error } = await supabase.auth.getSession();

    if (error || !data.session) {
        window.location.href = "login.html";
        return false;
    }

    const user = data.session.user;

    const { data: role, error: roleError } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .maybeSingle();

    if (roleError || !role ||
        !["admin", "viewer"].includes(role.role)) {

        console.error("Erro de autorização:", roleError);
        await supabase.auth.signOut();
        window.location.href = "login.html";
        return false;
    }

    currentRole = role.role;

    if (currentRole === "admin") {
        adminPanel.hidden = false;
        adminNavBtn.hidden = false;
    }

    return true;
}

// CARREGAR VÍDEOS
async function loadVideos() {
    videoGrid.textContent = "Carregando biblioteca...";

    const { data, error } = await supabase
        .from("library_videos")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        console.error(error);
        videoGrid.textContent = "Erro ao carregar vídeos.";
        return;
    }

    videos = data || [];

    await renderVideos(videos);

    if (currentRole === "admin") {
        renderAdminVideos();
    }
}

// CRIAR CARDS DOS VÍDEOS
async function renderVideos(list) {
    videoGrid.replaceChildren();

    if (!list.length) {
        videoGrid.textContent = "Nenhum vídeo encontrado.";
        return;
    }

    for (const video of list) {
        const { data, error } = await supabase.storage
            .from("private-videos")
            .createSignedUrl(video.storage_path, 3600);

        if (error) {
            console.error("Erro no vídeo:", error);
            continue;
        }

        const card = document.createElement("article");
        card.className = "video-card";

        const player = document.createElement("video");
        player.src = data.signedUrl;
        player.controls = true;
        player.preload = "metadata";
        player.playsInline = true;

        const title = document.createElement("h3");
        title.textContent = video.title;

        const description = document.createElement("p");
        description.textContent = video.description || "";

        card.append(player, title, description);
        videoGrid.appendChild(card);
    }
}

// LISTA DE ADMINISTRAÇÃO
function renderAdminVideos() {
    adminVideoList.replaceChildren();

    if (!videos.length) {
        adminVideoList.textContent = "Nenhum vídeo cadastrado.";
        return;
    }

    for (const video of videos) {
        const item = document.createElement("div");
        item.className = "admin-video-item";

        const title = document.createElement("strong");
        title.textContent = video.title;

        const editButton = document.createElement("button");
        editButton.textContent = "Editar";
        editButton.type = "button";

        editButton.addEventListener("click", () => {
            editVideo(video);
        });

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Excluir";
        deleteButton.type = "button";

        deleteButton.addEventListener("click", () => {
            deleteVideo(video);
        });

        item.append(title, editButton, deleteButton);
        adminVideoList.appendChild(item);
    }
}

// ENVIAR VÍDEO
uploadForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (currentRole !== "admin") return;

    const title = document.getElementById("videoTitle").value.trim();
    const description = document.getElementById("videoDescription").value.trim();
    const file = document.getElementById("videoFile").files[0];

    if (!file || !title) {
        uploadMessage.textContent = "Preencha o título e escolha um vídeo.";
        return;
    }

    if (!file.type.startsWith("video/")) {
        uploadMessage.textContent = "Selecione um arquivo de vídeo válido.";
        return;
    }

    // Upload simples recomendado apenas para arquivos menores.
    if (file.size > 50 * 1024 * 1024) {
        uploadMessage.textContent =
            "Arquivo acima de 50 MB. Precisaremos configurar upload resumível.";
        return;
    }

    uploadButton.disabled = true;
    uploadMessage.textContent = "Enviando vídeo...";

    const extension = file.name.includes(".")
        ? file.name.split(".").pop().toLowerCase().replace(/[^a-z0-9]/g, "")
        : "mp4";

    const storagePath = `${crypto.randomUUID()}.${extension}`;

    try {
        const { error: uploadError } = await supabase.storage
            .from("private-videos")
            .upload(storagePath, file, {
                contentType: file.type,
                upsert: false
            });

        if (uploadError) throw uploadError;

        const { error: insertError } = await supabase
            .from("library_videos")
            .insert({
                title,
                description,
                storage_path: storagePath
            });

        if (insertError) {
            await supabase.storage
                .from("private-videos")
                .remove([storagePath]);

            throw insertError;
        }

        uploadMessage.textContent = "Vídeo cadastrado com sucesso!";
        uploadForm.reset();

        await loadVideos();

    } catch (error) {
        console.error("Erro no cadastro:", error);
        uploadMessage.textContent = "Erro: " + error.message;

    } finally {
        uploadButton.disabled = false;
    }
});

// EDITAR INFORMAÇÕES
async function editVideo(video) {
    if (currentRole !== "admin") return;

    const newTitle = prompt("Novo título:", video.title);

    if (newTitle === null) return;

    if (!newTitle.trim()) {
        alert("O título não pode ficar vazio.");
        return;
    }

    const newDescription = prompt(
        "Nova descrição:",
        video.description || ""
    );

    if (newDescription === null) return;

    const { error } = await supabase
        .from("library_videos")
        .update({
            title: newTitle.trim(),
            description: newDescription.trim()
        })
        .eq("id", video.id);

    if (error) {
        alert("Erro ao editar: " + error.message);
        return;
    }

    await loadVideos();
}

// EXCLUIR VÍDEO
async function deleteVideo(video) {
    if (currentRole !== "admin") return;

    const confirmed = confirm(
        `Deseja realmente excluir "${video.title}"?`
    );

    if (!confirmed) return;

    const { error: storageError } = await supabase.storage
        .from("private-videos")
        .remove([video.storage_path]);

    if (storageError) {
        alert("Erro ao excluir arquivo: " + storageError.message);
        return;
    }

    const { error: databaseError } = await supabase
        .from("library_videos")
        .delete()
        .eq("id", video.id);

    if (databaseError) {
        alert("Arquivo removido, mas houve erro no catálogo: " +
            databaseError.message);
        return;
    }

    await loadVideos();
}

// PESQUISA
searchInput.addEventListener("input", async () => {
    const term = searchInput.value.toLowerCase().trim();

    const filtered = videos.filter(video =>
        (video.title || "").toLowerCase().includes(term) ||
        (video.description || "").toLowerCase().includes(term)
    );

    await renderVideos(filtered);
});

// ABRIR PAINEL
adminNavBtn.addEventListener("click", () => {
    adminPanel.scrollIntoView({ behavior: "smooth" });
});

// SAIR DA CONTA
logoutBtn.addEventListener("click", async () => {
    await supabase.auth.signOut();
    window.location.href = "login.html";
});

// INICIAR APLICAÇÃO
async function startApp() {
    const authorized = await checkAccess();

    if (authorized) {
        await loadVideos();
    }
}

startApp();
