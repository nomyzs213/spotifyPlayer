import express from "express";
import playlistManager from "../controllers/loadSpotifyData/playlistManager.js";
const loadPlaylists = express.Router();


loadPlaylists.post('/api/getPlaylists' , async (req, res, next) => {

    if(req.session.playlists) return res.status(200).json({playlists: req.session.playlists});

    try{
        const playlists = await playlistManager.getUserPlaylists(req, res);
        return res.status(200).json({playlists: playlists});
    }
    catch (err){
        return res.status(err.status? err.status : 400).json({redirectError: true, error: {status: err.status , message: err.message}});
    }

})

loadPlaylists.post('/api/generatePlaylists' , async (req, res , next) => {
    try{
        await playlistManager.proceed(req, res);
        return res.status(204);
    }
    catch (err){
        return res.status(err.status).json({redirectError: true, error: {status: err.status , message: err.message}});
    }
});

loadPlaylists.post('/api/hasLikedSongs' , async (req, res) => {
    try{
        const hasLikedSongs = await playlistManager.hasLikedSongs(req, res);
        return res.status(200).json({hasLikedSongs});
    }
    catch (err){
        return res.status(err.status).json({redirectError: true, error: {status: err.status , message: err.message}});
    }
});

export default loadPlaylists;