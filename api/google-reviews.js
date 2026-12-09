// ============================================================
// MILGIL CLEANING & FUMIGATION SERVICES
// REAL GOOGLE REVIEWS API
// VERCEL SERVERLESS FUNCTION
// ============================================================

export default async function handler(req, res) {

  /*
   * Allow browser requests
   */
  res.setHeader(
    "Access-Control-Allow-Origin",
    "*"
  );

  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET"
  );

  res.setHeader(
    "Cache-Control",
    "no-store"
  );


  /* ==========================================================
     GOOGLE API KEY
  ========================================================== */

  const API_KEY =
    process.env.GOOGLE_MAPS_API_KEY;


  if (!API_KEY) {

    return res.status(500).json({
      success: false,
      error: "Google Maps API key is not configured."
    });

  }


  try {

    /* ========================================================
       STEP 1
       FIND THE EXACT MILGIL BUSINESS
    ======================================================== */

    const searchResponse =
      await fetch(
        "https://places.googleapis.com/v1/places:searchText",
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json",

            "X-Goog-Api-Key":
              API_KEY,

            "X-Goog-FieldMask":
              "places.id,places.displayName,places.googleMapsUri,places.rating,places.userRatingCount"
          },

          body: JSON.stringify({

            textQuery:
              "MILGIL CLEANING AND FUMIGATION SERVICES Nairobi Kenya",

            languageCode:
              "en",

            maxResultCount:
              5

          })
        }
      );


    const searchData =
      await searchResponse.json();


    if (
      !searchResponse.ok ||
      !searchData.places ||
      !searchData.places.length
    ) {

      console.error(
        "Google Place Search failed:",
        searchData
      );

      return res.status(502).json({
        success: false,
        error:
          "Milgil Google Business was not found."
      });

    }


    /* ========================================================
       CHOOSE MILGIL RESULT
    ======================================================== */

    const milgilPlace =
      searchData.places.find(function (place) {

        const name =
          place.displayName?.text ||
          "";

        return name
          .toLowerCase()
          .includes("milgil");

      }) ||
      searchData.places[0];


    const placeId =
      milgilPlace.id;


    if (!placeId) {

      return res.status(502).json({
        success: false,
        error:
          "Google did not return a Place ID for Milgil."
      });

    }


    /* ========================================================
       STEP 2
       GET PLACE DETAILS INCLUDING REAL REVIEWS
    ======================================================== */

    const detailsResponse =
      await fetch(
        "https://places.googleapis.com/v1/places/" +
        encodeURIComponent(placeId),
        {
          method: "GET",

          headers: {

            "X-Goog-Api-Key":
              API_KEY,

            "X-Goog-FieldMask":
              [
                "id",
                "displayName",
                "rating",
                "userRatingCount",
                "googleMapsUri",
                "reviews"
              ].join(",")
          }
        }
      );


    const detailsData =
      await detailsResponse.json();


    if (!detailsResponse.ok) {

      console.error(
        "Google Place Details failed:",
        detailsData
      );

      return res.status(502).json({
        success: false,
        error:
          "Google could not return the reviews."
      });

    }


    /* ========================================================
       BUSINESS INFORMATION
    ======================================================== */

    const business = {

      name:
        detailsData.displayName?.text ||
        "Milgil Cleaning & Fumigation Services",

      rating:
        Number(
          detailsData.rating || 0
        ),

      reviewCount:
        Number(
          detailsData.userRatingCount || 0
        ),

      googleMapsUri:
        detailsData.googleMapsUri ||
        "https://maps.app.goo.gl/1mWvuBXFDffimB2v9"

    };


    /* ========================================================
       CONVERT GOOGLE REVIEW OBJECTS
    ======================================================== */

    const reviews =
      Array.isArray(detailsData.reviews)
        ? detailsData.reviews.map(function (review) {

            return {

              /*
               * EXACT REVIEWER NAME
               */
              author:
                review.authorAttribution
                  ?.displayName ||
                "Google customer",


              /*
               * EXACT GOOGLE REVIEW TEXT
               */
              text:
                review.text?.text ||
                review.originalText?.text ||
                "",


              /*
               * EXACT STAR RATING
               */
              rating:
                Number(
                  review.rating || 0
                ),


              /*
               * GOOGLE'S RELATIVE DATE
               */
              relativeTime:
                review.relativePublishTimeDescription ||
                "",


              /*
               * REVIEWER PROFILE
               */
              authorUri:
                review.authorAttribution
                  ?.uri ||
                null,


              /*
               * REVIEWER PHOTO
               */
              authorPhotoUri:
                review.authorAttribution
                  ?.photoUri ||
                null,


              /*
               * GOOGLE REVIEW URL
               */
              googleMapsUri:
                review.googleMapsUri ||
                business.googleMapsUri

            };

          })

          /*
           * Only reviews containing actual written text.
           */
          .filter(function (review) {

            return (
              review.text &&
              review.text.trim().length > 0
            );

          })

        : [];


    /* ========================================================
       RETURN DATA TO WEBSITE
    ======================================================== */

    return res.status(200).json({

      success: true,

      business,

      reviews

    });


  } catch (error) {

    console.error(
      "Milgil Google Reviews server error:",
      error
    );


    return res.status(500).json({

      success: false,

      error:
        "Unable to load Google reviews."

    });

  }

}