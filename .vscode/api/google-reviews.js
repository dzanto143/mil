// ============================================================
// MILGIL CLEANING & FUMIGATION SERVICES
// GOOGLE REVIEWS API
// VERCEL SERVERLESS FUNCTION
//
// ENVIRONMENT VARIABLE REQUIRED:
// GOOGLE_MAPS_API_KEY
// ============================================================

export default async function handler(req, res) {

  // ----------------------------------------------------------
  // CORS / JSON
  // ----------------------------------------------------------

  res.setHeader(
    "Content-Type",
    "application/json; charset=utf-8"
  );

  res.setHeader(
    "Cache-Control",
    "no-store, no-cache, must-revalidate"
  );


  // ----------------------------------------------------------
  // ONLY GET
  // ----------------------------------------------------------

  if (req.method !== "GET") {

    return res.status(405).json({
      success: false,
      error: "Method not allowed."
    });

  }


  // ----------------------------------------------------------
  // API KEY
  // ----------------------------------------------------------

  const API_KEY =
    process.env.GOOGLE_MAPS_API_KEY;

  if (!API_KEY) {

    console.error(
      "GOOGLE_MAPS_API_KEY is missing."
    );

    return res.status(500).json({
      success: false,
      error: "Google Maps API key is not configured."
    });

  }


  try {

    // ========================================================
    // STEP 1
    // FIND MILGIL BUSINESS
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
              "places.id,places.displayName,places.formattedAddress"
          },

          body: JSON.stringify({

            textQuery:
              "MILGIL CLEANING AND FUMIGATION SERVICES Nairobi Kenya",

            pageSize: 5

          })

        }
      );


    const searchText =
      await searchResponse.text();


    let searchData;

    try {

      searchData =
        JSON.parse(searchText);

    } catch {

      console.error(
        "Google search returned invalid JSON:",
        searchText
      );

      return res.status(502).json({
        success: false,
        error:
          "Google Places search returned an invalid response."
      });

    }


    if (!searchResponse.ok) {

      console.error(
        "Google search error:",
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


    const places =
      Array.isArray(
        searchData.places
      )
        ? searchData.places
        : [];


    // ========================================================
    // STEP 2
    // FIND THE CORRECT MILGIL BUSINESS
    // ========================================================

    const place =
      places.find(function (item) {

        const name =
          String(
            item?.displayName?.text || ""
          ).toLowerCase();

        return (
          name.includes("milgil")
        );

      }) || places[0];


    if (!place || !place.id) {

      return res.status(404).json({

        success: false,

        error:
          "MILGIL CLEANING AND FUMIGATION SERVICES was not found on Google."

      });

    }


    const placeId =
      place.id;


    // ========================================================
    // STEP 3
    // GET REAL GOOGLE REVIEWS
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

    } catch {

      console.error(
        "Google details returned invalid JSON:",
        detailsText
      );

      return res.status(502).json({

        success: false,

        error:
          "Google Places returned an invalid review response."

      });

    }


    if (!detailsResponse.ok) {

      console.error(
        "Google details error:",
        detailsData
      );

      return res.status(
        detailsResponse.status
      ).json({

        success: false,

        error:
          detailsData?.error?.message ||
          "Google Places review request failed."

      });

    }


    // ========================================================
    // STEP 4
    // EXTRACT BUSINESS INFORMATION
    // ========================================================

    const businessName =
      detailsData?.displayName?.text ||
      place?.displayName?.text ||
      "MILGIL CLEANING AND FUMIGATION SERVICES";


    const rating =
      Number(
        detailsData?.rating || 0
      );


    const reviewCount =
      Number(
        detailsData?.userRatingCount || 0
      );


    const googleMapsUri =
      detailsData?.googleMapsUri ||
      "https://maps.app.goo.gl/1mWvuBXFDffimB2v9";


    // ========================================================
    // STEP 5
    // CONVERT GOOGLE REVIEWS
    // ========================================================

    const googleReviews =
      Array.isArray(
        detailsData?.reviews
      )
        ? detailsData.reviews
        : [];


    const reviews =
      googleReviews
        .map(function (review) {

          const author =
            review?.authorAttribution?.displayName ||
            "Google reviewer";


          // EXACT REVIEW TEXT FROM GOOGLE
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


          const googleReviewUri =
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

            // THIS IS THE REAL GOOGLE REVIEW
            text,

            rating:
              reviewRating,

            relativeTime,

            publishTime,

            googleMapsUri:
              googleReviewUri,

            authorUri,

            authorPhotoUri

          };

        })

        // Only display reviews that actually contain
        // written review text.
        .filter(function (review) {

          return (
            typeof review.text === "string" &&
            review.text.trim().length > 0
          );

        });


    // ========================================================
    // STEP 6
    // RETURN TO WEBSITE
    // ========================================================

    return res.status(200).json({

      success: true,

      business: {

        name:
          businessName,

        rating,

        reviewCount,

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
        "Unable to retrieve Google reviews."

    });

  }

}