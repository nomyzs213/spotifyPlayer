import {TopMenu} from "../general_components/top_menu/topMenu.jsx";
import "../../styles/general.css";
import "./playlists.css";
import "../../styles/scrollbar.css";
import {useRef, useState} from "react";
import {useLikedSongs, usePlaylists} from "../../custom_hooks/usePlaylists.js";
import {useRedirectLoggedOutUser} from "../../custom_hooks/sessionData.js";
import likedSongsImg from "./liked_songs.svg";
import {useMediaQuery} from "@uidotdev/usehooks";
import "../../styles/more-button.css";

export const Playlists = () => {
    const [isLoading] = useRedirectLoggedOutUser();
    const [selected, setSelected] = useState([]);
    const [hasLikedSongs, setHasLikedSongs] = useState(null);
    const  [playlists, setPlaylists] = useState(null);
    const [itemsCount , setItemsCount] = useState(0);
    const [generatedPlaylistName, setGeneratedPlaylistName] = useState(null);

    const [playlistNames, setNames] = useState([]);
    const [error, setError] = useState(null);

    const isLoadingLikedSongs = useLikedSongs(setHasLikedSongs);
    const isLoadingPlaylists = usePlaylists(setPlaylists);

    const moods = ["energetic" , "chill" , "sad" , "happy"];
    const isPhone = useMediaQuery("only screen and (max-width: 768px)")
    const [showAllPlaylists, setShowAllPlaylists] = useState(false);


    const likedSongsObj = {
        id: "#mcxppd3032",
        // losowa wartość - byle dzialało a spotify nie ma szans ze zwroci w takim formacie jak to
        title: "liked songs",
        src: likedSongsImg
    }

    const includesLikedSongs = () =>{
        return selected.includes(likedSongsObj.id);
    }

    const generate = async (e) => {
        e.preventDefault();
        const response = await fetch(`/api/generatePlaylists`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({selected: selected, likedSongs: includesLikedSongs(), name: generatedPlaylistName})
        });

        if(response.status !== 204){
            setError("problem with generating playlist. try again later. ");
        }
    }

    const updateSelected = (p) => {
        setSelected(prevState=>{
            if(prevState.includes(p.id)) return [...prevState.filter(name => name !== p.id)];
            else if(prevState.length < 5 ) return [...prevState, p.id];
            else return [...prevState];
        });

        setNames(prevState => {
            if(prevState.includes(p.name)) return [...prevState.filter(title => title !== p.name)];
            else if(prevState.length < 5) return [...prevState, p.name];
            else return [...prevState];
        });

        setItemsCount(prevState => {
            if(selected.includes(p.id)) return prevState - p.songCount;
            else if(prevState.length < 5) return prevState + p.songCount;
            else return prevState;
        });
    }


    return(
        <>
            {!showAllPlaylists && <TopMenu/>}
            {isLoading || isLoadingLikedSongs && isLoadingPlaylists  && <h1>LOADING...</h1>}
            {!isLoading && !isLoadingLikedSongs && !isLoadingPlaylists && playlists &&  <main>

                { (!isPhone || (isPhone && showAllPlaylists) )&&
                    <PlaylistContainer
                        playlists={playlists}
                        hasLikedSongs={hasLikedSongs}
                        setFunction={updateSelected}
                        selected={selected}
                        likedSongs={likedSongsObj}
                        isPhone={isPhone}
                        setShowAllPlaylists={setShowAllPlaylists}
                    />
                }

                {isPhone && !showAllPlaylists && <
                    MobileCompressedPlaylists
                    hasLikedSongs={hasLikedSongs}
                    setFunction={updateSelected}
                    playlists={playlists}
                    selected={selected}
                    likedSongs={likedSongsObj}
                    setShowAllPlaylists={setShowAllPlaylists}
                />
                }

                <GeneratePlaylistForm moods={moods} playlistNames={playlistNames} setName={setGeneratedPlaylistName} generate={generate}/>

            </main>}
        </>
    )
}


const PlaylistContainer = ({hasLikedSongs, setFunction, playlists, selected, likedSongs, isPhone , setShowAllPlaylists}) => {
    return (
        <section className={"playlist-container"}>
            {isPhone && <button className={"close-popup"} onClick={() => setShowAllPlaylists(false)}>X</button>}
            <h2>Select playlist</h2>
            <div className={isPhone ? "mobile-playlist-box" : "playlist-box"}>
                {hasLikedSongs && <Playlist item={likedSongs} key={likedSongs.id} id={likedSongs.id} selected={selected} onClick={()=> setFunction(likedSongs) } isLikedSongs={true}/>}
                {playlists.map(p => <Playlist
                    item={p}
                    key={p.id}
                    id={p.id}
                    selected={selected}
                    onClick={() => setFunction(p)}
                    isLikedSongs={false} />)
                }
            </div>
        </section>
    );
}

const MobileCompressedPlaylists = ({hasLikedSongs, setFunction, playlists, selected, likedSongs ,setShowAllPlaylists}) => {
    return (
        <section>
            <h2>Select playlist</h2>
            <div className={"mobile-compressed"}>
                {hasLikedSongs && <Playlist item={likedSongs} key={likedSongs.id} id={likedSongs.id} selected={selected} onClick={()=> setFunction(likedSongs)} isLikedSongs={true}/> }
                {playlists.slice(0, 2).map(p =>
                    <Playlist
                        key={p.id}
                        item={p}
                        id={p.id}
                        selected={selected}
                        onClick={() => setFunction(p)}
                    />
                )}
            </div>
            <button onClick={() => setShowAllPlaylists(true)} className={"mobile-more-btn"}>see all playlists</button>
        </section>
    )
}
const Playlist = ({item, id, selected, onClick, isLikedSongs})=> {

    return (
        <section className={"playlist"} onClick={onClick}>
            <div className={`img-box ${selected.includes(id) ? 'selected-playlist' : ""}`} id={`${id}`}>
                <img src={item.url} alt={"playlist img"} loading={"lazy"}/>
            </div>
            <div className={"playlist-info"}>
                <h2>{item.name}</h2>
                <p hidden={isLikedSongs}>{item.songCount} items</p>
            </div>
        </section>
    );
}

const GeneratePlaylistForm = ({moods, playlistNames, setName, itemsCount , generate}) => {
    const ref = useRef(null);

    return (
        <div>
            <section className={`creation-menu`}>
                <label>UNIQUE playlist name<input ref={ref} onInput={() => setName(ref.current.value.trimEnd().trimStart())} type={"text"} placeholder={"playlist name..."} autoComplete={"off"} name={"playlist-name"}/></label>
                <label>select mood <select name={"select-mood"}>
                    {moods.map(m => <option key={m}>{m}</option>)}
                </select></label>
                {itemsCount > 0 && <p>estimated wait time: {itemsCount} s</p>}
                <button className={"action-btn"} onClick={(e) => {void generate(e)}}>GENERATE PLAYLIST</button>
            </section>

            <div className={"select-box"}>SELECTED PLAYLISTS: {playlistNames.length> 0 ? playlistNames.map((n , i) => <p key={i}> {n}</p>) : "NONE"} </div>
        </div>
    );

}