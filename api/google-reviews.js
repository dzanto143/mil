// ============================================================
// MILGIL CLEANING & FUMIGATION SERVICES
// GOOGLE REVIEWS - VERCEL SERVERLESS FUNCTION
// ============================================================
//
// FILE:
// api/google-reviews.js
//
// VERCEL ENVIRONMENT VARIABLE:
// GOOGLE_MAPS_API_KEY
//
// IMPORTANT:
// Never put GOOGLE_MAPS_API_KEY in index.html.
//
// ============================================================

export default async function handler(req, res) {

  // ==========================================================
  // ONLY ALLOW GET
  // ==========================================================

  if (req.method !== "GET") {

    return res.status(405).json({
      success: false,
      error: "Method not allowed"
    });

  }


  // ==========================================================
  // GET GOOGLE API KEY
  // ==========================================================

  const API_KEY =
    process.env.GOOGLE_MAPS_API_KEY;


  if (!API_KEY) {

    console.error(
      "GOOGLE_MAPS_API_KEY is missing from Vercel."
    );

    return res.status(500).json({

      success: false,

      error:
        "Google Maps API key is not configured on Vercel."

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
              [
                "places.id",
                "places.displayName",
                "places.formattedAddress",
                "places.googleMapsUri",
                "places.googleMapsLinks"
              ].join(",")

          },

          body:
            JSON.stringify({

              textQuery:
                "Milgil Cleaning and Fumigation Services, Kinoo, Nairobi, Kenya",

              languageCode:
                "en",

              regionCode:
                "KE",

              pageSize:
                10,

              includePureServiceAreaBusinesses:
                true

            })

        }
      );


    // ========================================================
    // CHECK SEARCH RESPONSE
    // ========================================================

    if (!searchResponse.ok) {

      const errorText =
        await searchResponse.text();

      console.error(
        "Google Places Search Error:",
        errorText
      );

      return res.status(502).json({

        success: false,

        error:
          "Google business search failed.",

        details:
          errorText

      });

    }


    const searchData =
      await searchResponse.json();


    const places =
      Array.isArray(searchData.places)
        ? searchData.places
        : [];


    // ========================================================
    // NO BUSINESS FOUND
    // ========================================================

    if (!places.length) {

      return res.status(404).json({

        success: false,

        error:
          "Milgil Cleaning & Fumigation Services was not found on Google."

      });

    }


    // ========================================================
    // FIND EXACT BUSINESS
    // ========================================================

    const normalizedTarget =
      "milgil cleaning and fumigation services";


    let place =
      places.find(function (item) {

        const name =
          String(
            item?.displayName?.text || ""
          )
            .toLowerCase()
            .trim();

        return (
          name === normalizedTarget
        );

      });


    // ========================================================
    // SECONDARY MATCH
    // ========================================================

    if (!place) {

      place =
        places.find(function (item) {

          const name =
            String(
              item?.displayName?.text || ""
            )
              .toLowerCase();

          return (
            name.includes("milgil") &&
            name.includes("fumigation")
          );

        });

    }


    // ========================================================
    // FALLBACK TO FIRST GOOGLE RESULT
    // ========================================================

    if (!place) {
      place = places[0];
    }


    const placeId =
      place?.id;


    // ========================================================
    // CHECK PLACE ID
    // ========================================================

    if (!placeId) {

      return res.status(404).json({

        success: false,

        error:
          "Google did not return a Place ID."

      });

    }


    console.log(
      "Milgil Google Place ID:",
      placeId
    );


    // ========================================================
    // STEP 2
    // GET PLACE DETAILS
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
                "formattedAddress",
                "rating",
                "userRatingCount",
                "reviews",
                "googleMapsUri",
                "googleMapsLinks"
              ].join(",")

          }

        }
      );


    // ========================================================
    // CHECK DETAILS RESPONSE
    // ========================================================

    if (!detailsResponse.ok) {

      const errorText =
        await detailsResponse.text();

      console.error(
        "Google Place Details Error:",
        errorText
      );

      return res.status(502).json({

        success: false,

        error:
          "Google Place Details request failed.",

        details:
          errorText

      });

    }


    const data =
      await detailsResponse.json();


    // ========================================================
    // BUSINESS INFORMATION
    // ========================================================

    const businessName =
      data?.displayName?.text ||
      place?.displayName?.text ||
      "Milgil Cleaning & Fumigation Services";


    const address =
      data?.formattedAddress ||
      place?.formattedAddress ||
      "Nairobi, Kenya";


    const rating =
      Number(
        data?.rating || 0
      );


    const reviewCount =
      Number(
        data?.userRatingCount || 0
      );


    // ========================================================
    // GOOGLE MAPS URL
    // ========================================================

    const googleMapsUri =
      data?.googleMapsUri ||
      place?.googleMapsUri ||
      "https://www.google.com/maps";


    const reviewsUri =
      data?.googleMapsLinks?.reviewsUri ||
      googleMapsUri;


    // ========================================================
    // GOOGLE REVIEWS
    // ========================================================

    const rawReviews =
      Array.isArray(data?.reviews)
        ? data.reviews
        : [];


    const reviews =
      rawReviews.map(function (review) {

        const author =
          review?.authorAttribution || {};


        return {

          author:
            author.displayName ||
            "Google reviewer",

          authorUri:
            author.uri ||
            null,

          authorPhotoUri:
            author.photoUri ||
            null,

          rating:
            Number(
              review?.rating || 0
            ),

          text:
            review?.text?.text ||
            review?.originalText?.text ||
            "",

          languageCode:
            review?.text?.languageCode ||
            review?.originalText?.languageCode ||
            "en",

          relativeTime:
            review?.relativePublishTimeDescription ||
            "",

          googleMapsUri:
            review?.googleMapsUri ||
            reviewsUri

        };

      });


    // ========================================================
    // SORT REVIEWS
    //
    // Highest rated first.
    // ========================================================

    reviews.sort(function (a, b) {

      return (
        Number(b.rating || 0) -
        Number(a.rating || 0)
      );

    });


    // ========================================================
    // FINAL RESPONSE
    // ========================================================

    const result = {

      success: true,

      business: {

        id:
          data?.id ||
          placeId,

        name:
          businessName,

        address:
          address,

        rating:
          rating,

        reviewCount:
          reviewCount,

        googleMapsUri:
          googleMapsUri,

        reviewsUri:
          reviewsUri

      },

      reviews:
        reviews

    };


    // ========================================================
    // CACHE
    // ========================================================

    res.setHeader(
      "Cache-Control",
      "public, s-maxage=600, stale-while-revalidate=3600"
    );


    // ========================================================
    // RETURN
    // ========================================================

    return res.status(200).json(
      result
    );


  } catch (error) {

    console.error(
      "Milgil Google Reviews Error:",
      error
    );


    return res.status(500).json({

      success: false,

      error:
        "Unable to load Google reviews.",

      details:
        error?.message ||
        String(error)

    });

  }

}