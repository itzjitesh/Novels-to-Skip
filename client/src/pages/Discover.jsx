import { Link } from "react-router-dom";
import { useTitle } from "../lib/hooks.js";
import { BookFinder, useAiEnabled } from "../components/AI.jsx";
import { Empty } from "../components/ui.jsx";

export default function Discover() {
  useTitle("Find your next read");
  const enabled = useAiEnabled();
  return (
    <div className="discover">
      {enabled ? (
        <BookFinder />
      ) : (
        <Empty title="AI recommendations are coming soon" action={<Link className="btn btn-primary" to="/books">Browse summaries</Link>}>
          In the meantime, browse by verdict or genre.
        </Empty>
      )}
    </div>
  );
}
