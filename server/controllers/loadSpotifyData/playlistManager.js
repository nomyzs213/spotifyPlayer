import {throwError} from "../../utlils/errorManager.js";
import {spotifyFetchSchema} from "../../utlils/spotifyFetchSchema.js";
import {sessionActions} from "../../utlils/session_actions.js";
import areCodesExpired from "../../utlils/areCodesExpired.js";
import refreshing from "../refreshCodes.js";
import {fetched_songs} from "../../models/fetched_songs.js";
import gemini from "../../utlils/geminiAI.js";
import {setTimeout} from "timers/promises";


    class playlistsManager{
        constructor() {
            this.MOOD_MAPPING = {
                energetic: ['workout', 'banger', 'party', 'energetic', 'rock', 'fast'],
                chill: ['chill', 'relax', 'lo-fi', 'ambient', 'calm', 'sleep'],
                sad: ['sad', 'melancholy', 'heartbreak', 'depressing', 'cry'],
                happy: ['happy', 'fun', 'upbeat', 'summer', 'feel good']
            };
        }

        #matchesMood(req, tagsList){
            if(!req.body.mood) throwError("no mood found", 401);

            let searchedMood;
            switch (req.body.mood){
                case 'energetic':
                    searchedMood = this.MOOD_MAPPING.energetic;
                    break;
                case 'chill':
                    searchedMood = this.MOOD_MAPPING.chill;
                    break;
                    case 'sad':
                        searchedMood = this.MOOD_MAPPING.sad;
                        break;
                        case 'happy':
                            searchedMood = this.MOOD_MAPPING.happy
                            break;
                default: throwError("no mood found", 403);
            }

            const tagsAmount = tagsList.length;
            if( tagsAmount  ===  0) return null;
            let moodCount = 0;
            tagsList.forEach(tag => {
                if(searchedMood.includes(tag)) moodCount++;
            });

            return moodCount > Math.floor(tagsAmount / 2);
        }

        async getUserPlaylists(req , res){
            if(!req.session.user) throwError("unauthorized access" ,401);

            const accessToken = req.session.user.accessToken;
            const limit = "50";
            const offset = "0";

            await refreshing.refreshTokens(req , res , await areCodesExpired(req.session.user.id));

            const response = await fetch(
                "https://api.spotify.com/v1/me/playlists"
                + "?offset=" + offset
                + "&limit=" + limit,
                {
                    method: "GET",
                    headers: {
                        "Authorization": spotifyFetchSchema.basicHeader(accessToken),
                        "Content-Type": "application/json"
                    }
                }
            );

            if(!response.ok) {
                const data = await response.json();
                throwError(data.error.message, data.error.status);
            }

            const data = await response.json();
            if(!data.items) throwError(data.error.message, data.error.status);
            const playlists = data.items;
            const compressedPlaylists = [];

            playlists.forEach(el => {
                compressedPlaylists.push({
                    id: el.id,
                    url: el?.images?.at(0).url,
                    name: el?.name,
                    songCount: el.items.total

                })
            });

            req.session.playlists = compressedPlaylists;
            return compressedPlaylists;
        }


        async #getTracksDetails(req, res , playlistId) {
            if (!req.session.user) throwError("unauthorized access", 401);
            if (!req.body.id) throwError("something went wrong with choosing playlist", 500);


            const allItems = [];
            const reqUrl = `https://api.spotify.com/v1/playlists/${playlistId}/items`;
            const accessToken = req.session.user.accessToken;
            const max = "?limit=50";
            const filter = "&fields=items(track(name ,artists(name) , uri) ),next";

            await refreshing.refreshTokens(req , res , await areCodesExpired(req.session.user.id));

            const response = await fetch(reqUrl + max + filter, {
                method: "GET",
                headers: {
                    "Authorization": spotifyFetchSchema.basicHeader(accessToken),
                    "Content-Type": "application/json"
                }
            });

            if(!response.ok) {
                const data = await response.json();
                throwError(data.error.message, data.error.status);
            }

            const data = await response.json();
            if(data.error) throwError(data.error.status, data.error.message);
            let next = data.next;
            allItems.push(...data.items);

            while(next){
                await refreshing.refreshTokens(req , res , await areCodesExpired(req.session.user.id));

                const response = await fetch(next + filter , {
                    method:  "GET",
                    headers: {
                        "Authorization": spotifyFetchSchema.basicHeader(accessToken),
                        "Content-Type": "application/json"
                    }
                });
                if(!response.ok) {
                    const data = await response.json();
                    throwError(data.error.message, data.error.status);
                }
                const data = await response.json();
                if(!data.items) throwError(data.error.message, data.error.status);

                allItems.push(...data.items);
                next = data.next;

                await setTimeout(200);
            }


            return allItems;
        }

        async #getLikedSongs(req, res){
            if(!req.body.likedSongs) throwError("unauthorized liked songs get", 401);
            if (!req.session.user) throwError("unauthorized access - no session", 401);
            if (!req.body.id) throwError("something went wrong with choosing playlist", 500);


            const max = "?limit=50";
            const accessToken = req.session.user.accessToken ;
            const allSongs = [];

            await refreshing.refreshTokens(req , res , await areCodesExpired(req.session.user.id));

            const response = await fetch("https://api.spotify.com/v1/me/tracks"+ max , {
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": spotifyFetchSchema.basicHeader(accessToken)
                }
            });

            if(!response.ok) {
                const data = await response.json();
                throwError(data.error.message, data.error.status);
            }

            const data = await response.json();
            allSongs.push(...data.items);

            let next = data.next;
            while (next){
                await refreshing.refreshTokens(req , res , await areCodesExpired(req.session.user.id));

                const response = await fetch(next, {
                    "method": "GET",
                    headers: {
                        'Authorization': spotifyFetchSchema.basicHeader(accessToken),
                        "Content-Type": "application/json"
                    }
                });

                if(!response.ok){
                    const data = await response.json();
                    throwError(data.error.message, data.error.status);
                }

                const data = await response.json();

                next = data.next;
                allSongs.push(...data.items);
                await setTimeout(200);

            }
            return allSongs;
        }
        async hasLikedSongs(req, res){
            if(!req.session.user) throwError("unauthorized access", 401);
            const limit = "?limit=1";
            const accessToken = req.session.user.accessToken;

            await refreshing.refreshTokens(req , res , await areCodesExpired(req.session.user.id));

            const response = await fetch("https://api.spotify.com/v1/me/tracks" + limit, {
                method: "GET",
                headers: {
                    "Authorization": spotifyFetchSchema.basicHeader(accessToken),
                    "Content-Type": "application/json"
                }
            });

            if(!response.ok){
                const data = await response.json();
                throwError(data.error.message, data.error.status);
            }
            const data = await response.json();
            return data.total > 0;

        }
        // wywalic api i zostawic tylko gemini ?
        // spotify sie wywalilo i do nowych aplikacji juz nie daja statow swoich wiec no idealnie

        async #getSongsMoodTags(req, res, allSongs){
            if(!req.session.user) throwError("unauthorized access", 401);

            const matchingSongs = [];
            const songsForGemini = [];

            const pushSong = (song) => {
                if(this.#matchesMood(req, song.tagNames)) matchingSongs.push(song.track);
            }

            async function getTagsFromDb(id){
                try{
                    const found = await fetched_songs.findByPk(id)
                    if(found) return found;
                    else return false;
                }
                catch (err){
                    throwError("problem with db", 500);
                }
            }

            const compressedSongs = [];
            for(const song of allSongs){
                compressedSongs.push({
                    artist: song.track.artists[0].name,
                    name: song.track.name,
                    id: song.track.id
                })
            }

            let songsSlice = allSongs.slice(0, 50);
            let offset = 0;

            while(songsSlice.length > 0){

                for(const song in compressedSongs){
                    const found = getTagsFromDb(song.id);
                    if(found) {
                        const matched= this.#matchesMood(req, found.tags);
                        if(matched) matchingSongs.push(song);
                    }
                    else songsForGemini.push(song);
                }

                const geminiResponse = await gemini.evaluateTracksTags(songsForGemini, this.MOOD_MAPPING);
                const songsWithTags = geminiResponse.filter(s => s.moods.length > 0 && s.moods.length <= 4);
                const songsWithoutTags = geminiResponse.filter(s => s.moods.length === 0);

                try{
                    await fetched_songs.bulkCreate(songsWithTags);
                }
                catch (err){
                    throwError("problem with db", 500);
                }

                for(const song of songsWithoutTags){
                    const url  = `https://ws.audioscrobbler.com/2.0/?method=track.gettoptags&artist=${song.artist}&track=${song.name}&api_key=YOUR_API_KEY&format=json`;
                    const response = await fetch(url , {
                        method: "GET",
                        headers: {"Content-Type": "application/json"}
                    });

                    const data = await response.json();
                    if(data && data.error === 6) continue;

                    if(data?.error && data.error !== 6) {
                        throwError(`${data.message}: ${data.error}`, 500);
                        return;
                    }

                    const tags = [];
                    if(data.toptags.tag.length === 0) continue;

                    for(const el of data?.toptags?.tag){
                        song.tags.push(el.name.toLowerCase());
                    }

                    if(this.#matchesMood(req, tags)) matchingSongs.push(song);
                    await setTimeout(200);
                }

                try{
                    await fetched_songs.bulkCreate(songsWithoutTags);
                }
                catch (err){
                    throwError("problem with db" , 500);
                }
                offset+=50;
                songsSlice = allSongs.slice(offset, offset+50);

                }

            let tagNames = [];

            try{
                await fetched_songs.create({
                    name: songName,
                    artist: artist,
                    tags: tagNames
                })
            }
            catch (err){
                throwError("problem with db" , 500);
            }

            if(matchingSongs.length > 0) return matchingSongs;
            return null;
        }

        async #createPlaylist(req , res){
            if(!req.session.user) throwError("unauthorized access", 401);

            await refreshing.refreshTokens(req , res , await areCodesExpired(req.session.user.id));
            const accessToken = req.session.user.accessToken;

            const response = await fetch("https://api.spotify.com/v1/me/playlists" , {
                method: "POST",
                headers: {
                    'Authorization': spotifyFetchSchema.basicHeader(accessToken),
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    name: req.body.name,
                    public: false,
                    description: ""
                })
            });

            if(!response.ok) {
                const data = await response.json();
                throwError(data.error.message, data.error.status);
            }
            const data = await response.json();
            if(!data.id) throwError(data.error.message, data.error.status);
            return data.id;
        }

        async #fillPlaylist(req, res , playlistId, matchingSongs){
            if(!req.session.user) throwError("unauthorized access", 401);

            await refreshing.refreshTokens(req , res , await areCodesExpired(req.session.user.id));
            const accessToken = req.session.user.accessToken;
            let positionNumber = 0;

            const uris = matchingSongs.map(song => song.uri).slice(0, 500);

            while(positionNumber < uris.length){
                const slicedUris = uris.slice(positionNumber , positionNumber + 100) || null;
                if(slicedUris.length === 0) break;

                const response = await fetch(`https://api.spotify.com/v1/playlists/${playlistId}/tracks`, {
                    method: "POST",
                    headers: {
                        'Authorization': spotifyFetchSchema.basicHeader(accessToken),
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        uris: slicedUris,
                        position: positionNumber
                    })
                });

                if(!response.ok) {
                    const data = await response.json();
                    throwError(data.error.message, data.error.status);
                }
                positionNumber+=100;
            }

            return uris.length;
        }


        async proceed(req, res){

            let allSongs = [];
            const idsArr = req.body.selected;

            if(req.body.likedSongs)  allSongs = await this.#getLikedSongs(req,res);
            if(idsArr){
                for(let i = 0; i < idsArr.length; i++){
                    const songs = await this.#getTracksDetails(req, res, idsArr[i]);
                    allSongs.push(...songs);
                }
            }

            const matchingSongs = await this.#getSongsMoodTags(req, res, allSongs);

            if(!matchingSongs) {
                return res.status(200).json({
                    success: true,
                    message: "couldnt find any songs that match selected mood"
                });
            }

            const playlistId = await this.#createPlaylist(req, res);
            const songsCount = await this.#fillPlaylist(req, res, playlistId, matchingSongs);
            res.status(200).json({
                success: true,
                message: "created playlist with songs of selected moood",
                count: songsCount
            })
        }
    }

    const playlistManager = new playlistsManager();
    export default playlistManager;


