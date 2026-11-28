fn main() {
    println!("cargo:rerun-if-changed=game-save-migrations");
    tauri_build::build();
}
