import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { LayoutGrid } from "lucide-react";

interface Topic {
  id: string;
  name: string;
  slug: string;
  sort_order: number;
}

interface TopicNavProps {
  topics: Topic[];
  selectedTopicId: string | null;
}

const TopicNav = ({ topics, selectedTopicId }: TopicNavProps) => {
  return (
    <section className="py-6 sm:py-8 border-t border-border">
      <div className="flex items-center gap-3 mb-5">
        <LayoutGrid className="h-5 w-5 text-primary" />
        <h2 className="text-xl sm:text-2xl font-bold text-foreground">Chủ đề</h2>
      </div>
      <div className="flex flex-wrap gap-2 sm:gap-3">
        <Button
          asChild
          variant={selectedTopicId === null ? "default" : "outline"}
          size="sm"
          className="rounded-full px-5 py-2 text-sm font-medium transition-all"
        >
          <Link to="/">Tất cả</Link>
        </Button>
        {topics.map(topic => (
          <Button
            asChild
            key={topic.id}
            variant={selectedTopicId === topic.id ? "default" : "outline"}
            size="sm"
            className="rounded-full px-5 py-2 text-sm font-medium transition-all"
          >
            <Link to={`/?topic=${encodeURIComponent(topic.slug)}`}>{topic.name}</Link>
          </Button>
        ))}
      </div>
    </section>
  );
};

export default TopicNav;
