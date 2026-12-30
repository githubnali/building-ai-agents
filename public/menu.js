export async function getMenu() {
    console.log("Fetching menu...");

    //todo: fetch a live api or database for menu items, but for now return a static list
    const resp = await fetch("http://127.0.0.1:3001/menu.json");
    const menuItems = await resp.json();
    return menuItems;
}