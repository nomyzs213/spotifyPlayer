import {useState, useEffect} from "react";

export const usePlaylists = (setPlaylists) => {
    const [isLoading, setLoading] = useState(true);

    useEffect(() => {
         const load = async () => {
            const response = await fetch("/api/getPlaylists", {
                method: 'POST',
                headers: {
                    "Content-Type": "application/json"
                }
            })

            const data = await response.json();
            const playlists = data.playlists.sort((a ,b) => b.songCount - a.songCount);
            setPlaylists(playlists);
            setLoading(false);
        };
         void load();
    }, []);

    return isLoading;
}

export const useLikedSongs = (setHasLikedSongs) => {
    const [isLoading, setLoading] = useState(true)

    useEffect(() => {
        const load = async () => {
            const response = await fetch("/api/hasLikedSongs",{
                method: 'POST',
                headers: {
                    "Content-Type": "application/json"
                }
            });
            if(!response.ok) {
                return;
            }
            const data = await response.json();

            setHasLikedSongs(data.hasLikedSongs);
            setLoading(false);
        }

        void load();
    }, []);

    return isLoading;

}