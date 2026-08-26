/* =========================================================
   CONFIGURATION
========================================================= */

/*
    URL DE TON GOOGLE APPS SCRIPT

    Après avoir déployé Code.gs comme Web App,
    colle ici l'URL obtenue.

    Exemple :
    https://script.google.com/macros/s/XXXXXXXXXXXX/exec
*/

const URL_GOOGLE_SCRIPT =
    "COLLE_ICI_URL_GOOGLE_APPS_SCRIPT";


/*
    Numéro WhatsApp Burundi

    Format international :
    +257 + numéro
*/

const WHATSAPP_NUMBER =
    "25768546449";


/*
    Clé utilisée pour localStorage
*/

const STORAGE_KEY =
    "paiements_application";


/* =========================================================
   ELEMENTS HTML
========================================================= */

const paymentForm =
    document.getElementById("paymentForm");

const paymentTableBody =
    document.getElementById("paymentTableBody");

const emptyMessage =
    document.getElementById("emptyMessage");

const message =
    document.getElementById("message");

const btnSave =
    document.getElementById("btnSave");

const btnClear =
    document.getElementById("btnClear");

const btnWhatsApp =
    document.getElementById("btnWhatsApp");

const btnWeather =
    document.getElementById("btnWeather");


/* =========================================================
   INITIALISATION
========================================================= */

document.addEventListener(
    "DOMContentLoaded",
    function () {

        /*
            Mettre la date actuelle
            automatiquement dans le formulaire.
        */

        const dateInput =
            document.getElementById("datePaiement");

        const today =
            new Date()
                .toISOString()
                .split("T")[0];

        dateInput.value = today;


        /*
            Afficher les paiements
            déjà enregistrés localement.
        */

        afficherPaiements();


        /*
            Charger automatiquement
            la météo.
        */

        chargerMeteo();

    }
);


/* =========================================================
   LOCAL STORAGE
========================================================= */

/*
    Récupérer les paiements
*/

function getPaiements() {

    const data =
        localStorage.getItem(STORAGE_KEY);

    if (!data) {
        return [];
    }

    try {

        return JSON.parse(data);

    } catch (error) {

        console.error(
            "Erreur localStorage :",
            error
        );

        return [];

    }

}


/*
    Sauvegarder les paiements
*/

function savePaiements(paiements) {

    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(paiements)
    );

}


/* =========================================================
   FORMULAIRE
========================================================= */

paymentForm.addEventListener(
    "submit",
    async function (event) {

        event.preventDefault();


        /*
            Désactiver temporairement
            le bouton.
        */

        btnSave.disabled = true;

        btnSave.textContent =
            "⏳ Enregistrement...";


        /*
            Récupérer les données.
        */

        const paiement = {

            id:
                Date.now(),

            nom:
                document
                    .getElementById("nom")
                    .value
                    .trim(),

            matricule:
                document
                    .getElementById("matricule")
                    .value
                    .trim(),

            telephone:
                document
                    .getElementById("telephone")
                    .value
                    .trim(),

            email:
                document
                    .getElementById("email")
                    .value
                    .trim(),

            montant:
                Number(
                    document
                        .getElementById("montant")
                        .value
                ),

            typePaiement:
                document
                    .getElementById("typePaiement")
                    .value,

            modePaiement:
                document
                    .getElementById("modePaiement")
                    .value,

            bordereau:
                document
                    .getElementById("bordereau")
                    .value
                    .trim(),

            datePaiement:
                document
                    .getElementById("datePaiement")
                    .value,

            observation:
                document
                    .getElementById("observation")
                    .value
                    .trim(),

            dateEnregistrement:
                new Date().toISOString()

        };


        /* =================================================
           VALIDATION
        ================================================== */

        if (
            !paiement.nom ||
            !paiement.telephone ||
            !paiement.montant ||
            !paiement.typePaiement ||
            !paiement.modePaiement ||
            !paiement.datePaiement
        ) {

            afficherMessage(
                "Veuillez remplir tous les champs obligatoires.",
                "error"
            );

            resetBouton();

            return;

        }


        if (paiement.montant <= 0) {

            afficherMessage(
                "Le montant doit être supérieur à zéro.",
                "error"
            );

            resetBouton();

            return;

        }


        /* =================================================
           1. SAUVEGARDE LOCALE
        ================================================== */

        const paiements =
            getPaiements();

        paiements.push(paiement);

        savePaiements(paiements);


        /*
            Actualiser immédiatement
            le tableau.
        */

        afficherPaiements();


        /* =================================================
           2. ENVOI GOOGLE SHEETS
        ================================================== */

        let googleSheetSuccess = false;


        try {

            googleSheetSuccess =
                await envoyerVersGoogleSheet(
                    paiement
                );

        } catch (error) {

            console.error(
                "Google Sheets :",
                error
            );

        }


        /* =================================================
           MESSAGE FINAL
        ================================================== */

        if (googleSheetSuccess) {

            afficherMessage(
                "✅ Paiement enregistré localement et dans Google Sheets.",
                "success"
            );

        } else {

            afficherMessage(
                "⚠️ Paiement enregistré localement. Google Sheets n'a pas pu être contacté.",
                "error"
            );

        }


        /*
            Réinitialiser le formulaire.
        */

        paymentForm.reset();


        /*
            Remettre la date.
        */

        document.getElementById(
            "datePaiement"
        ).value =
            new Date()
                .toISOString()
                .split("T")[0];


        resetBouton();

    }
);


/* =========================================================
   ENVOI VERS GOOGLE SHEETS
========================================================= */

async function envoyerVersGoogleSheet(paiement) {

    /*
        Vérifier si l'URL existe.
    */

    if (
        !URL_GOOGLE_SCRIPT ||
        URL_GOOGLE_SCRIPT.includes("COLLE_ICI")
    ) {

        console.warn(
            "URL Google Apps Script non configurée."
        );

        return false;

    }


    /*
        Envoi vers Google Apps Script.
    */

    const response =
        await fetch(
            URL_GOOGLE_SCRIPT,
            {

                method: "POST",

                headers: {
                    "Content-Type":
                        "text/plain;charset=utf-8"
                },

                body:
                    JSON.stringify({
                        action: "ajouterPaiement",
                        paiement: paiement
                    })

            }
        );


    if (!response.ok) {

        throw new Error(
            "Erreur HTTP : " +
            response.status
        );

    }


    /*
        Essayer de lire la réponse.
    */

    try {

        const result =
            await response.json();

        console.log(
            "Google Sheets :",
            result
        );

        return result.success === true;

    } catch (error) {

        console.warn(
            "Réponse Google Apps Script non JSON.",
            error
        );

        /*
            Le paiement peut quand même
            avoir été enregistré.
        */

        return true;

    }

}


/* =========================================================
   AFFICHER LES PAIEMENTS
========================================================= */

function afficherPaiements() {

    const paiements =
        getPaiements();


    paymentTableBody.innerHTML =
        "";


    if (paiements.length === 0) {

        emptyMessage.classList.remove(
            "hidden"
        );

        return;

    }


    emptyMessage.classList.add(
        "hidden"
    );


    /*
        Afficher du plus récent
        au plus ancien.
    */

    const paiementsInverse =
        [...paiements].reverse();


    paiementsInverse.forEach(
        function (paiement, index) {

            const row =
                document.createElement("tr");


            row.innerHTML = `

                <td>
                    ${index + 1}
                </td>

                <td>
                    ${escapeHTML(paiement.nom)}
                </td>

                <td>
                    ${escapeHTML(
                        paiement.matricule || "-"
                    )}
                </td>

                <td>
                    ${escapeHTML(
                        paiement.telephone
                    )}
                </td>

                <td>
                    ${formatMontant(
                        paiement.montant
                    )}
                </td>

                <td>
                    ${escapeHTML(
                        paiement.typePaiement
                    )}
                </td>

                <td>
                    ${escapeHTML(
                        paiement.modePaiement
                    )}
                </td>

                <td>
                    ${escapeHTML(
                        paiement.datePaiement
                    )}
                </td>

                <td>

                    <button
                        class="delete-btn"
                        onclick="supprimerPaiement(${paiement.id})"
                    >
                        🗑️ Supprimer
                    </button>

                </td>

            `;


            paymentTableBody.appendChild(
                row
            );

        }
    );

}


/* =========================================================
   SUPPRIMER UN PAIEMENT
========================================================= */

function supprimerPaiement(id) {

    const confirmation =
        confirm(
            "Voulez-vous vraiment supprimer ce paiement de cet appareil ?"
        );


    if (!confirmation) {
        return;
    }


    let paiements =
        getPaiements();


    paiements =
        paiements.filter(
            paiement =>
                paiement.id !== id
        );


    savePaiements(
        paiements
    );


    afficherPaiements();


    afficherMessage(
        "Paiement supprimé du stockage local.",
        "success"
    );

}


/* =========================================================
   SUPPRIMER TOUS LES PAIEMENTS
========================================================= */

btnClear.addEventListener(
    "click",
    function () {

        const paiements =
            getPaiements();


        if (paiements.length === 0) {

            afficherMessage(
                "Aucun paiement à supprimer.",
                "error"
            );

            return;

        }


        const confirmation =
            confirm(
                "ATTENTION : voulez-vous supprimer tous les paiements locaux ?"
            );


        if (!confirmation) {
            return;
        }


        localStorage.removeItem(
            STORAGE_KEY
        );


        afficherPaiements();


        afficherMessage(
            "Tous les paiements locaux ont été supprimés.",
            "success"
        );

    }
);


/* =========================================================
   WHATSAPP
========================================================= */

btnWhatsApp.addEventListener(
    "click",
    function () {

        /*
            Ouvrir directement WhatsApp
            pour le numéro +257 68546449.

            Aucun prompt.
            Aucun alert.
        */

        const whatsappURL =
            `https://wa.me/${WHATSAPP_NUMBER}`;


        window.open(
            whatsappURL,
            "_blank"
        );

    }
);


/* =========================================================
   METEO
========================================================= */

async function chargerMeteo() {

    const weatherStatus =
        document.getElementById(
            "weatherStatus"
        );


    const weatherCard =
        document.getElementById(
            "weatherCard"
        );


    weatherStatus.textContent =
        "📍 Recherche de votre position...";


    weatherCard.classList.add(
        "hidden"
    );


    /*
        Vérifier si la géolocalisation
        est disponible.
    */

    if (!navigator.geolocation) {

        weatherStatus.textContent =
            "❌ Votre navigateur ne supporte pas la géolocalisation.";

        return;

    }


    /*
        Demander la position.
    */

    navigator.geolocation.getCurrentPosition(

        async function (position) {

            const latitude =
                position.coords.latitude;

            const longitude =
                position.coords.longitude;


            weatherStatus.textContent =
                "🌦️ Récupération de la météo...";


            try {

                await recupererMeteo(
                    latitude,
                    longitude
                );

            } catch (error) {

                console.error(
                    "Erreur météo :",
                    error
                );

                weatherStatus.textContent =
                    "❌ Impossible de récupérer la météo.";

            }

        },


        function (error) {

            console.error(
                "Géolocalisation :",
                error
            );


            let texte =
                "❌ Impossible d'obtenir votre position.";


            if (error.code === 1) {

                texte =
                    "❌ Vous avez refusé l'accès à votre position.";

            }


            if (error.code === 2) {

                texte =
                    "❌ Position indisponible.";

            }


            if (error.code === 3) {

                texte =
                    "❌ Délai de géolocalisation dépassé.";

            }


            weatherStatus.textContent =
                texte;

        },


        {
            enableHighAccuracy: true,

            timeout: 10000,

            maximumAge: 300000
        }

    );

}


/* =========================================================
   API OPEN-METEO
========================================================= */

async function recupererMeteo(
    latitude,
    longitude
) {

    /*
        API Open-Meteo.

        current :
        - temperature_2m
        - relative_humidity_2m
        - weather_code
        - wind_speed_10m
    */

    const url =
        "https://api.open-meteo.com/v1/forecast" +

        `?latitude=${latitude}` +

        `&longitude=${longitude}` +

        "&current=" +

        "temperature_2m," +

        "relative_humidity_2m," +

        "weather_code," +

        "wind_speed_10m" +

        "&timezone=auto";


    const response =
        await fetch(url);


    if (!response.ok) {

        throw new Error(
            "Erreur API météo : " +
            response.status
        );

    }


    const data =
        await response.json();


    const current =
        data.current;


    /*
        Température.
    */

    document.getElementById(
        "temperature"
    ).textContent =
        Math.round(
            current.temperature_2m
        );


    /*
        Humidité.
    */

    document.getElementById(
        "humidity"
    ).textContent =
        current.relative_humidity_2m +
        " %";


    /*
        Vent.
    */

    document.getElementById(
        "wind"
    ).textContent =
        current.wind_speed_10m +
        " km/h";


    /*
        Description météo.
    */

    const weatherInfo =
        getWeatherDescription(
            current.weather_code
        );


    document.getElementById(
        "weatherIcon"
    ).textContent =
        weatherInfo.icon;


    document.getElementById(
        "weatherDescription"
    ).textContent =
        weatherInfo.description;


    /*
        Afficher la position.
    */

    document.getElementById(
        "location"
    ).textContent =
        `${latitude.toFixed(3)}, ${longitude.toFixed(3)}`;


    /*
        Afficher la carte météo.
    */

    document.getElementById(
        "weatherCard"
    ).classList.remove(
        "hidden"
    );


    /*
        Afficher le fuseau horaire.
    */

    document.getElementById(
        "weatherStatus"
    ).textContent =
        `📍 Météo actuelle — ${data.timezone}`;

}


/* =========================================================
   DESCRIPTION METEO
========================================================= */

function getWeatherDescription(code) {

    const weatherCodes = {

        0: {
            description: "Ciel dégagé",
            icon: "☀️"
        },

        1: {
            description: "Principalement dégagé",
            icon: "🌤️"
        },

        2: {
            description: "Partiellement nuageux",
            icon: "⛅"
        },

        3: {
            description: "Couvert",
            icon: "☁️"
        },

        45: {
            description: "Brouillard",
            icon: "🌫️"
        },

        48: {
            description: "Brouillard givrant",
            icon: "🌫️"
        },

        51: {
            description: "Bruine légère",
            icon: "🌦️"
        },

        53: {
            description: "Bruine modérée",
            icon: "🌦️"
        },

        55: {
            description: "Bruine forte",
            icon: "🌧️"
        },

        61: {
            description: "Pluie légère",
            icon: "🌦️"
        },

        63: {
            description: "Pluie modérée",
            icon: "🌧️"
        },

        65: {
            description: "Pluie forte",
            icon: "🌧️"
        },

        71: {
            description: "Neige légère",
            icon: "🌨️"
        },

        73: {
            description: "Neige modérée",
            icon: "🌨️"
        },

        75: {
            description: "Neige forte",
            icon: "❄️"
        },

        80: {
            description: "Averses légères",
            icon: "🌦️"
        },

        81: {
            description: "Averses modérées",
            icon: "🌧️"
        },

        82: {
            description: "Averses fortes",
            icon: "⛈️"
        },

        95: {
            description: "Orage",
            icon: "⛈️"
        },

        96: {
            description: "Orage avec grêle",
            icon: "⛈️"
        },

        99: {
            description: "Orage fort avec grêle",
            icon: "⛈️"
        }

    };


    return (
        weatherCodes[code] || {

            description:
                "Conditions inconnues",

            icon:
                "🌍"

        }
    );

}


/* =========================================================
   BOUTON METEO
========================================================= */

btnWeather.addEventListener(
    "click",
    chargerMeteo
);


/* =========================================================
   AFFICHER MESSAGE
========================================================= */

function afficherMessage(
    texte,
    type
) {

    message.textContent =
        texte;


    message.className =
        "message " + type;


    setTimeout(
        function () {

            message.classList.add(
                "hidden"
            );

        },
        5000
    );

}


/* =========================================================
   RESET BOUTON
========================================================= */

function resetBouton() {

    btnSave.disabled =
        false;

    btnSave.textContent =
        "💾 Enregistrer le paiement";

}


/* =========================================================
   FORMAT MONTANT
========================================================= */

function formatMontant(montant) {

    return new Intl.NumberFormat(
        "fr-FR"
    ).format(montant) + " BIF";

}


/* =========================================================
   SECURITE HTML
========================================================= */

function escapeHTML(value) {

    if (
        value === null ||
        value === undefined
    ) {

        return "";

    }


    return String(value)

        .replace(
            /&/g,
            "&amp;"
        )

        .replace(
            /</g,
            "&lt;"
        )

        .replace(
            />/g,
            "&gt;"
        )

        .replace(
            /"/g,
            "&quot;"
        )

        .replace(
            /'/g,
            "&#039;"
        );

}