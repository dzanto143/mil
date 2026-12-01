// ============================================================
// MILGIL CLEANING & FUMIGATION SERVICES
// GOOGLE REVIEWS - VERCEL SERVERLESS FUNCTION
// ============================================================
//
// FILE:
// api/google-reviews.js
//
// VERCEL ENVIRONMENT VARIABLE:
//
// GOOGLE_MAPS_API_KEY
//
// IMPORTANT:
// Enable "Places API (New)" in Google Cloud.
// Billing must also be enabled on the Google Cloud project.
//
// ============================================================

export default async function handler(req, res) {

  /*
  ============================================================
  METHOD CHECK
  ============================================================
  */

  if (req.method !== "GET") {

    return res.status(405).json({
      success: false,
      error: "Method not allowed"
    });

  }


  /*
  ============================================================
  GOOGLE API KEY
  ============================================================
  */

  const API_KEY =
    process.env.GOOGLE_MAPS_API_KEY;


  if (!API_KEY) {

    console.error(
      "GOOGLE_MAPS_API_KEY is missing from Vercel."
    );

    return res.status(500).json({
      success: false,
      error:
        "GOOGLE_MAPS_API_KEY is not configured in Vercel."
    });

  }


  try {

    /*
    ==========================================================
    STEP 1
    SEARCH FOR MILGIL BUSINESS
    ==========================================================
    */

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
                "places.location"
              ].join(",")
          },

          body: JSON.stringify({

            textQuery:
              "Milgil Cleaning and Fumigation Services, Nairobi, Kenya",

            languageCode:
              "en",

            regionCode:
              "KE",

            pageSize:
              10

          })

        }
      );


    /*
    ==========================================================
    READ GOOGLE RESPONSE
    ==========================================================
    */

    const searchText =
      await searchResponse.text();


    console.log(
      "Google Search HTTP:",
      searchResponse.status
    );


    console.log(
      "Google Search Response:",
      searchText
    );


    let searchData = null;


    try {

      searchData =
        JSON.parse(searchText);

    } catch (error) {

      return res.status(502).json({
        success: false,
        error:
          "Google Places returned an invalid response.",
        googleResponse:
          searchText.substring(0, 1000)
      });

    }


    /*
    ==========================================================
    CHECK GOOGLE SEARCH
    ==========================================================
    */

    if (!searchResponse.ok) {

      return res.status(502).json({

        success: false,

        error:
          "Google Places business search failed.",

        googleStatus:
          searchResponse.status,

        googleError:
          searchData?.error?.message ||
          searchData?.error ||
          searchData

      });

    }


    /*
    ==========================================================
    GET PLACES
    ==========================================================
    */

    const places =
      Array.isArray(
        searchData?.places
      )
        ? searchData.places
        : [];


    if (!places.length) {

      return res.status(404).json({

        success: false,

        error:
          "Google could not find Milgil Cleaning & Fumigation Services.",

        searchResponse:
          searchData

      });

    }


    /*
    ==========================================================
    FIND THE CORRECT MILGIL BUSINESS
    ==========================================================
    */

    const normalizedTarget =
      "milgil cleaning and fumigation services";


    let place =
      places.find(
        function (item) {

          const name =
            item?.displayName?.text
              ?.toLowerCase()
              ?.trim() ||
            "";

          return (
            name ===
            normalizedTarget
          );

        }
      );


    /*
    ----------------------------------------------------------
    SECONDARY MATCH
    ----------------------------------------------------------
    */

    if (!place) {

      place =
        places.find(
          function (item) {

            const name =
              item?.displayName?.text
                ?.toLowerCase()
                ?.trim() ||
              "";

            return (
              name.includes("milgil") &&
              (
                name.includes("cleaning") ||
                name.includes("fumigation")
              )
            );

          }
        );

    }


    /*
    ----------------------------------------------------------
    LAST RESORT
    ----------------------------------------------------------
    */

    if (!place) {

      place =
        places[0];

    }


    /*
    ==========================================================
    PLACE ID
    ==========================================================
    */

    const placeId =
      place?.id;


    console.log(
      "Milgil selected Google Place:",
      place
    );


    console.log(
      "Milgil Place ID:",
      placeId
    );


    if (!placeId) {

      return res.status(404).json({

        success: false,

        error:
          "Google did not return a Place ID.",

        places:
          places

      });

    }


    /*
    ==========================================================
    STEP 2
    GET PLACE DETAILS + REVIEWS
    ==========================================================
    */

    const detailsUrl =
      "https://places.googleapis.com/v1/places/" +
      encodeURIComponent(
        placeId
      );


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

            /*
            IMPORTANT:
            Request the individual review fields.
            */

            "X-Goog-FieldMask":
              [
                "id",
                "displayName",
                "formattedAddress",
                "rating",
                "userRatingCount",
                "reviews.name",
                "reviews.relativePublishTimeDescription",
                "reviews.rating",
                "reviews.text",
                "reviews.originalText",
                "reviews.authorAttribution",
                "reviews.googleMapsUri",
                "googleMapsUri",
                "googleMapsLinks"
              ].join(",")

          }

        }
      );


    /*
    ==========================================================
    READ DETAILS RESPONSE
    ==========================================================
    */

    const detailsText =
      await detailsResponse.text();


    console.log(
      "Google Details HTTP:",
      detailsResponse.status
    );


    console.log(
      "Google Details Response:",
      detailsText
    );


    let data = null;


    try {

      data =
        JSON.parse(
          detailsText
        );

    } catch (error) {

      return res.status(502).json({

        success: false,

        error:
          "Google Place Details returned an invalid response.",

        googleResponse:
          detailsText.substring(
            0,
            1000
          )

      });

    }


    /*
    ==========================================================
    CHECK DETAILS RESPONSE
    ==========================================================
    */

    if (!detailsResponse.ok) {

      return res.status(502).json({

        success: false,

        error:
          "Google Place Details request failed.",

        googleStatus:
          detailsResponse.status,

        googleError:
          data?.error?.message ||
          data?.error ||
          data

      });

    }


    /*
    ==========================================================
    BUSINESS INFORMATION
    ==========================================================
    */

    const businessName =
      data?.displayName?.text ||
      place?.displayName?.text ||
      "Milgil Cleaning & Fumigation Services";


    const address =
      data?.formattedAddress ||
      place?.formattedAddress ||
      "Nairobi, Kenya";


    const businessRating =
      Number(
        data?.rating || 0
      );


    const reviewCount =
      Number(
        data?.userRatingCount || 0
      );


    const googleMapsUri =
      data?.googleMapsUri ||
      place?.googleMapsUri ||
      "https://www.google.com/maps";


    const reviewsUri =
      data?.googleMapsLinks?.reviewsUri ||
      googleMapsUri;


    /*
    ==========================================================
    RAW REVIEWS
    ==========================================================
    */

    const rawReviews =
      Array.isArray(
        data?.reviews
      )
        ? data.reviews
        : [];


    /*
    ==========================================================
    FORMAT REVIEWS
    ==========================================================
    */

    const reviews =
      rawReviews.map(
        function (review) {

          const author =
            review?.authorAttribution ||
            {};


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

        }
      );


    /*
    ==========================================================
    RESULT
    ==========================================================
    */

    const result = {

      success:
        true,

      business: {

        id:
          data?.id ||
          placeId,

        name:
          businessName,

        address:
          address,

        rating:
          businessRating,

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


    /*
    ==========================================================
    CACHE
    ==========================================================
    */

    res.setHeader(
      "Cache-Control",
      "public, s-maxage=600, stale-while-revalidate=3600"
    );


    /*
    ==========================================================
    RETURN SUCCESS
    ==========================================================
    */

    return res.status(200).json(
      result
    );


  } catch (error) {

    console.error(
      "Milgil Google Reviews Fatal Error:",
      error
    );


    return res.status(500).json({

      success:
        false,

      error:
        "Unable to load Google reviews.",

      details:
        error?.message ||
        String(error)

    });

  }

}