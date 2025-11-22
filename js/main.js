const sideNav = $("#sideNav");
const menuToggleIcon = $(".menu-toggle-icon");
const mealDisplay = $("#mealDisplay"); 
const loader = $("#loader");
const API_BASE_URL = "https://www.themealdb.com/api/json/v1/1/";
const CACHEABLE_ENDPOINTS = new Set(["categories.php", "list.php?a=list", "list.php?i=list"]);

function cacheGet(key) {
    try { return JSON.parse(sessionStorage.getItem("apiCache:" + key)); } catch { return null; }
}
function cacheSet(key, data) {
    try { sessionStorage.setItem("apiCache:" + key, JSON.stringify(data)); } catch {}
}

// side menu

menuToggleIcon.on("click", function() {
    sideNav.toggleClass("open");
   
    if (sideNav.hasClass("open")) {
        menuToggleIcon.removeClass("fa-bars").addClass("fa-xmark");
        
        animateNavItems(true);
    } else {
        menuToggleIcon.removeClass("fa-xmark").addClass("fa-bars");
        
        animateNavItems(false);
    }
});


function animateNavItems(opening){
    const $items = $("#sideNav .nav-content ul > li");
    if(!$items.length) return;
    if(opening){
        $items.stop(true,true);
      
        $items.css({opacity:0, position:'relative', top:18});
        $items.each(function(i){
            $(this).delay(i*90).animate({opacity:1, top:0}, 320, 'swing');
        });
    } else {
       
        $items.stop(true,true).animate({opacity:0, top:18}, 140, 'swing');
    }
}




function toggleLoader(show) {
    if (show) {
        loader.removeClass("d-none");
    } else {
        loader.addClass("d-none");
    }
}


function displayMeals(meals, containerSelector) {
    let cartona = "";
    const targetContainer = $(containerSelector);

    if (!meals) {
        targetContainer.html(`<p class="text-danger fs-3 col-12">No results found.</p>`);
        return;
    }
    
    for (const meal of meals) {
        cartona += `
            <div class="col-lg-3 col-md-4 col-sm-6">
                <div class="meal-card rounded-3 shadow-lg" data-id="${meal.idMeal}">
                    <img src="${meal.strMealThumb}" alt="${meal.strMeal}" class="w-100" loading="lazy">
                    <div class="meal-layer">
                        <h2 class="text-dark">${meal.strMeal}</h2>
                    </div>
                </div>
            </div>
        `;
    }
    targetContainer.html(cartona);
}

async function fetchAndDisplay(endpoint, containerSelector = "#mealDisplay") {
    const isSearch = endpoint.includes("search.php?s=") || endpoint.includes("search.php?f=");
    if (!isSearch && containerSelector === "#mealDisplay") { $(containerSelector).html(''); }
    
    if (containerSelector === '#mealDisplay') {
        $(containerSelector).removeClass('d-none');
    }

    const isCacheable = CACHEABLE_ENDPOINTS.has(endpoint);
    const cached = isCacheable ? cacheGet(endpoint) : null;
    if (cached) {
        if (endpoint === "categories.php") {
            displayCategories(cached.categories);
        } else if (endpoint === "list.php?a=list") {
            displaySimpleList(cached.meals, 'area');
        } else if (endpoint === "list.php?i=list") {
            displaySimpleList(cached.meals, 'ingredients');
        } else {
            displayMeals(cached.meals, containerSelector);
        }
        return;
    }

    toggleLoader(true);
    try {
        const response = await fetch(API_BASE_URL + endpoint);
        const data = await response.json();
        if (isCacheable) cacheSet(endpoint, data);

        if (endpoint.includes("categories.php")) {
            displayCategories(data.categories);
        } else if (endpoint.includes("list.php?a=list")) {
            displaySimpleList(data.meals, 'area');
        } else if (endpoint.includes("list.php?i=list")) {
            displaySimpleList(data.meals, 'ingredients');
        } else {
            displayMeals(data.meals, containerSelector);
        }
    } catch (error) {
        console.error("Error fetching data:", error);
        $(containerSelector).html(`<p class="text-danger fs-3 col-12">Failed to load content.</p>`);
    } finally {
        toggleLoader(false);
    }
}


// 3-here is search  functions (search by name and search by first letter)


function displaySearchInputs() {
    
    mealDisplay.removeClass('d-none');
    mealDisplay.html(`
        <div id="searchInputs" class="row py-4">
            <div class="col-md-6 mb-3">
                <input type="text" id="searchByName" class="form-control bg-dark text-white" placeholder="Search By Name">
            </div>
            <div class="col-md-6 mb-3">
                <input type="text" id="searchByFirstLetter" class="form-control bg-dark text-white" maxlength="1" placeholder="Search By First Letter">
            </div>
        </div>
        <div id="searchResults" class="row g-4">
            </div>
    `);

    attachSearchListeners();
}

function attachSearchListeners() {
  
    let nameTimer, letterTimer;
    $("#searchByName").on("keyup", function() {
        const query = $(this).val().trim();
        clearTimeout(nameTimer);
        nameTimer = setTimeout(() => {
            if (query.length > 2) {
                fetchAndDisplay(`search.php?s=${query}`, "#searchResults");
            } else if (query.length === 0) {
                $("#searchResults").html('');
            }
        }, 300);
    });

  
    $("#searchByFirstLetter").on("keyup", function() {
        const query = $(this).val().trim();
        clearTimeout(letterTimer);
        letterTimer = setTimeout(() => {
            if (query) {
                fetchAndDisplay(`search.php?f=${query[0]}`, "#searchResults");
            } else {
                $("#searchResults").html('');
            }
        }, 250);
    });
}

// list the functions

function displayCategories(categories) {
    let cartona = "";
    for (const category of categories) {
        cartona += `
            <div class="col-lg-3 col-md-4 col-sm-6">
                <div class="category-card rounded-3 shadow-lg cursor-pointer" 
                     data-category="${category.strCategory}">
                    <img src="${category.strCategoryThumb}" alt="${category.strCategory}" class="w-100" loading="lazy">
                    <div class="category-layer">
                        <h5>${category.strCategory}</h5>
                        <p>${category.strCategoryDescription.split(" ").slice(0, 18).join(" ")}</p>
                    </div>
                </div>
            </div>
        `;
    }
    $("#mealDisplay").html(cartona);
    
    $(".category-card").on("click", function() {
        const catName = $(this).data("category");
        fetchAndDisplay(`filter.php?c=${catName}`);
    });
}

function displaySimpleList(items, type) {
    let cartona = "";
    
    let key = (type === 'area') ? 'strArea' : 'strIngredient';
    let filterParam = (type === 'area') ? 'a' : 'i';

    
    if (type === 'ingredients' && Array.isArray(items)) {
        const cutoffIndex = items.findIndex(it => (it && it.strIngredient || '').toLowerCase() === 'beef gravy');
        if (cutoffIndex !== -1) {
            items = items.slice(0, cutoffIndex + 1);
        }
    }

    for (const item of items) {
        const iconMarkup = type === 'area'
            ? '<i class="fa-solid fa-house-laptop fa-4x mb-2 text-white"></i>'
            : '<i class="fa-solid fa-drumstick-bite fa-4x mb-3 text-white"></i>';

        let descHtml = '';
        if (type === 'ingredients' && item.strDescription) {
            const full = item.strDescription.trim();
            const words = full.split(/\s+/);
            const maxWords = 12;
            let short = words.slice(0, maxWords).join(' ');
            if (words.length > maxWords) short += '…';
            descHtml = `<p class="ingredients-desc text-white-90" title="${full.replace(/"/g,'&quot;')}">${short}</p>`;
        }

        cartona += `
            <div class="col-lg-3 col-md-4 col-sm-6">
                <div class="${type}-card text-center rounded-3 shadow-lg p-3 cursor-pointer" 
                     data-name="${item[key]}">
                    ${iconMarkup}
                    <h4 class="text-white ingredients-title">${item[key]}</h4>
                    ${descHtml}
                </div>
            </div>
        `;
    }
    $("#mealDisplay").html(cartona);
    
    $(`.${type}-card`).on("click", function() {
        const itemName = $(this).data("name");
        fetchAndDisplay(`filter.php?${filterParam}=${itemName}`);
    });
}




$(document).ready(function() {
    const onContact = $('body').hasClass('contact-page');
    if (onContact) return; 
    const hash = window.location.hash.replace('#','');
    switch (hash) {
        case 'categories':
            fetchAndDisplay('categories.php');
            break;
        case 'area':
            fetchAndDisplay('list.php?a=list');
            break;
        case 'ingredients':
            fetchAndDisplay('list.php?i=list');
            break;
        case 'search':
            displaySearchInputs();
            break;
        default:
            fetchAndDisplay('search.php?s=');
            break;
    }
});

// meal details

$(document).on("click", ".meal-card", function() {
    const mealId = $(this).data("id");
    if (mealId) {
        showMealDetails(mealId);
    }
});

async function showMealDetails(mealId) {
    toggleLoader(true);
    try {
        const resp = await fetch(`${API_BASE_URL}lookup.php?i=${mealId}`);
        const data = await resp.json();
        if (data.meals && data.meals[0]) {
            displayMealDetails(data.meals[0]);
        } else {
            mealDisplay.html('<p class="text-danger fs-4">Meal details not found.</p>');
        }
    } catch (e) {
        console.error(e);
        mealDisplay.html('<p class="text-danger fs-4">Failed to load meal details.</p>');
    } finally {
        toggleLoader(false);
    }
}

function displayMealDetails(meal) {
    let ingredientsMarkup = "";
    for (let i = 1; i <= 20; i++) {
        const ing = meal[`strIngredient${i}`];
        const meas = meal[`strMeasure${i}`];
        if (ing && ing.trim() !== "") {
            ingredientsMarkup += `<li class="badge-pill-info">${(meas||"" ).trim()} ${ing.trim()}</li>`;
        }
    }

    

        const detailHTML = `
            <div class="meal-detail mt-4">
                <div class="row g-4 align-items-start">
                    <!-- Left column: image + title only -->
                    <div class="col-lg-4">
                        <img src="${meal.strMealThumb}" alt="${meal.strMeal}" class="w-100 rounded-3 shadow mb-3" />
                        <h2 class="meal-name">${meal.strMeal}</h2>
                    </div>
                    <!-- Right column ordered visually as screenshot style -->
                    <div class="col-lg-8">
                        <h3 class="detail-heading">Instructions</h3>
                        <div class="instructions-box mb-4">${meal.strInstructions || 'No instructions available.'}</div>
                        <p class="meta-line"><span class="meta-label">Area :</span> <span class="meta-data">${meal.strArea || 'N/A'}</span></p>
                        <p class="meta-line"><span class="meta-label">Category :</span> <span class="meta-data">${meal.strCategory || 'N/A'}</span></p>
                        <h3 class="detail-heading">Recipes :</h3>
                        <ul class="ingredients-list d-flex flex-wrap p-0 m-0 mb-4">${ingredientsMarkup || '<li class="badge-pill-info" style="opacity:.5;">No Ingredients</li>'}</ul>
                        <h3 class="detail-heading">Tags :</h3>
                        <div class="action-buttons d-flex flex-wrap gap-3 mt-2 mb-2">
                            ${meal.strSource ? `<a target="_blank" href="${meal.strSource}" class="btn btn-success btn-source">Source</a>` : ''}
                            ${meal.strYoutube ? `<a target="_blank" href="${meal.strYoutube}" class="btn btn-danger btn-youtube">Youtube</a>` : ''}
                        </div>
                    </div>
                </div>
            </div>
        `;
        mealDisplay.html(detailHTML);
}


$(".nav-link").on("click", function(e) {
    e.preventDefault();
    sideNav.removeClass('open');
    menuToggleIcon.removeClass('fa-xmark').addClass('fa-bars');
    animateNavItems(false);
    const dataType = $(this).data('type');
    const onContact = $('body').hasClass('contact-page');
    if (onContact) {
        
        if (dataType === 'contact') return; 
        window.location.href = 'index.html#' + dataType;
        return;
    }
    if (dataType === 'contact') {
        window.location.href = 'contact.html';
        return;
    }
    switch (dataType) {
        case 'search':
            displaySearchInputs();
            break;
        case 'categories':
            fetchAndDisplay('categories.php');
            break;
        case 'area':
            fetchAndDisplay('list.php?a=list');
            break;
        case 'ingredients':
            fetchAndDisplay('list.php?i=list');
            break;
        default:
            fetchAndDisplay('search.php?s=');
            break;
    }
});


function showContacts(){ window.location.href = 'contact.html'; }