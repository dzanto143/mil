// ============================================================
// MILGIL CLEANING & FUMIGATION SERVICES
// GOOGLE REVIEWS API
// VERCEL SERVERLESS FUNCTION
//
// FILE:
// /api/google-reviews.js
//
// ENVIRONMENT VARIABLE:
// GOOGLE_MAPS_API_KEY
// ============================================================

export default async function handler(req, res) {

  // ==========================================================
  // RESPONSE HEADERS
  // ==========================================================

  res.setHeader(
    "Content-Type",
    "application/json; charset=utf-8"
  );

  res.setHeader(
    "Cache-Control",
    "no-store, no-cache, must-revalidate"
  );


  // ==========================================================
  // ONLY GET
  // ==========================================================

  if (req.method !== "GET") {

    return res.status(405).json({

      success: false,

      error:
        "Method not allowed."

    });

  }


  // ==========================================================
  // GOOGLE API KEY
  // ==========================================================

  const API_KEY =
    process.env.GOOGLE_MAPS_API_KEY;


  if (!API_KEY) {

    console.error(
      "MILGIL: GOOGLE_MAPS_API_KEY is missing."
    );


    return res.status(500).json({

      success: false,

      error:
        "GOOGLE_MAPS_API_KEY is not configured in Vercel."

    });

  }


  try {

    // ========================================================
    // STEP 1
    // SEARCH FOR THE EXACT BUSINESS
    // ========================================================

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
              [
                "places.id",
                "places.displayName",
                "places.formattedAddress",
                "places.googleMapsUri"
              ].join(",")

          },

          body: JSON.stringify({

            textQuery:
              "MILGIL CLEANING AND FUMIGATION SERVICES, Nairobi, Kenya",

            languageCode:
              "en",

            regionCode:
              "KE",

            pageSize:
              10

          })

        }
      );


    const searchText =
      await searchResponse.text();


    let searchData;


    try {

      searchData =
        JSON.parse(searchText);

    } catch (error) {

      console.error(
        "MILGIL: Google search invalid JSON:",
        searchText
      );


      return res.status(502).json({

        success: false,

        error:
          "Google Places search returned invalid JSON."

      });

    }


    // ========================================================
    // GOOGLE SEARCH ERROR
    // ========================================================

    if (!searchResponse.ok) {

      console.error(
        "MILGIL: Google search failed:",
        searchData
      );


      return res.status(
        searchResponse.status
      ).json({

        success: false,

        error:
          searchData?.error?.message ||
          "Google Places search failed."

      });

    }


    // ========================================================
    // GET PLACES
    // ========================================================

    const places =
      Array.isArray(
        searchData?.places
      )
        ? searchData.places
        : [];


    console.log(
      "MILGIL: Google places found:",
      places
    );


    // ========================================================
    // FIND MILGIL
    // ========================================================

    const place =
      places.find(function (item) {

        const name =
          String(
            item?.displayName?.text || ""
          ).toLowerCase();


        const address =
          String(
            item?.formattedAddress || ""
          ).toLowerCase();


        return (
          name.includes("milgil") &&
          (
            address.includes("nairobi") ||
            address.includes("kenya")
          )
        );

      }) ||

      places.find(function (item) {

        const name =
          String(
            item?.displayName?.text || ""
          ).toLowerCase();


        return name.includes("milgil");

      }) ||

      places[0];


    // ========================================================
    // NO BUSINESS FOUND
    // ========================================================

    if (!place || !place.id) {

      console.error(
        "MILGIL: Business was not found.",
        places
      );


      return res.status(404).json({

        success: false,

        error:
          "MILGIL CLEANING AND FUMIGATION SERVICES was not found in Google Places."

      });

    }


    const placeId =
      place.id;


    console.log(
      "MILGIL: Selected Google Place ID:",
      placeId
    );


    // ========================================================
    // STEP 2
    // GET PLACE DETAILS + REAL REVIEWS
    // ========================================================

    const detailsUrl =
      "https://places.googleapis.com/v1/places/" +
      encodeURIComponent(placeId);


    const detailsResponse =
      await fetch(
        detailsUrl,
        {

          method: "GET",

          headers: {

            "Content-Type":
              "application/json",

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


    const detailsText =
      await detailsResponse.text();


    let detailsData;


    try {

      detailsData =
        JSON.parse(detailsText);

    } catch (error) {

      console.error(
        "MILGIL: Google details invalid JSON:",
        detailsText
      );


      return res.status(502).json({

        success: false,

        error:
          "Google Places review response was invalid."

      });

    }


    // ========================================================
    // GOOGLE DETAILS ERROR
    // ========================================================

    if (!detailsResponse.ok) {

      console.error(
        "MILGIL: Google details failed:",
        detailsData
      );


      return res.status(
        detailsResponse.status
      ).json({

        success: false,

        error:
          detailsData?.error?.message ||
          "Google Places could not return the reviews."

      });

    }


    // ========================================================
    // BUSINESS INFORMATION
    // ========================================================

    const businessName =
      detailsData?.displayName?.text ||
      place?.displayName?.text ||
      "MILGIL CLEANING AND FUMIGATION SERVICES";


    const businessRating =
      Number(
        detailsData?.rating || 0
      );


    const userRatingCount =
      Number(
        detailsData?.userRatingCount || 0
      );


    const googleMapsUri =
      detailsData?.googleMapsUri ||
      place?.googleMapsUri ||
      "https://maps.app.goo.gl/1mWvuBXFDffimB2v9";


    // ========================================================
    // GOOGLE REVIEWS
    // ========================================================

    const googleReviews =
      Array.isArray(
        detailsData?.reviews
      )
        ? detailsData.reviews
        : [];


    console.log(
      "MILGIL: Google returned",
      googleReviews.length,
      "reviews."
    );


    // ========================================================
    // CONVERT GOOGLE REVIEW OBJECTS
    // ========================================================

    const reviews =
      googleReviews
        .map(function (review) {

          const author =
            review?.authorAttribution?.displayName ||
            "Google reviewer";


          // --------------------------------------------------
          // IMPORTANT:
          // THIS IS THE ACTUAL GOOGLE REVIEW TEXT
          // --------------------------------------------------

          const text =
            review?.originalText?.text ||
            review?.text?.text ||
            "";


          const reviewRating =
            Number(
              review?.rating || 0
            );


          const relativeTime =
            review?.relativePublishTimeDescription ||
            "";


          const publishTime =
            review?.publishTime ||
            "";


          const reviewGoogleMapsUri =
            review?.googleMapsUri ||
            googleMapsUri;


          const authorUri =
            review?.authorAttribution?.uri ||
            "";


          const authorPhotoUri =
            review?.authorAttribution?.photoUri ||
            "";


          return {

            author,

            text,

            rating:
              reviewRating,

            relativeTime,

            publishTime,

            googleMapsUri:
              reviewGoogleMapsUri,

            authorUri,

            authorPhotoUri

          };

        })


        // ----------------------------------------------------
        // ONLY REVIEWS WITH ACTUAL WRITTEN TEXT
        // ----------------------------------------------------

        .filter(function (review) {

          return (
            typeof review.text === "string" &&
            review.text.trim().length > 0
          );

        });


    console.log(
      "MILGIL: Written Google reviews:",
      reviews.length
    );


    // ========================================================
    // RETURN DATA TO WEBSITE
    // ========================================================

    return res.status(200).json({

      success: true,

      business: {

        name:
          businessName,

        rating:
          businessRating,

        reviewCount:
          userRatingCount,

        googleMapsUri

      },

      reviews

    });


  } catch (error) {

    console.error(
      "MILGIL GOOGLE REVIEWS ERROR:",
      error
    );


    return res.status(500).json({

      success: false,

      error:
        error?.message ||
        "Unable to retrieve Google reviews."

    });

  }

}